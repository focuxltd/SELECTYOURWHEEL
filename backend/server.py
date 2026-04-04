from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Query, Depends, UploadFile, File
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import secrets
import requests as http_requests
import uuid as uuid_mod
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# JWT Config
JWT_ALGORITHM = "HS256"

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=15), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_optional_user(request: Request) -> Optional[dict]:
    try:
        return await get_current_user(request)
    except HTTPException:
        return None

def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")

# ---------- OBJECT STORAGE ----------

STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
APP_NAME = "selectyourwheel"
_storage_key = None

def init_storage():
    global _storage_key
    if _storage_key:
        return _storage_key
    emergent_key = os.environ.get("EMERGENT_LLM_KEY")
    if not emergent_key:
        raise Exception("EMERGENT_LLM_KEY not set")
    resp = http_requests.post(f"{STORAGE_URL}/init", json={"emergent_key": emergent_key}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = http_requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str):
    key = init_storage()
    resp = http_requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ---------- SENDGRID EMAIL ----------

def send_enquiry_email(dealer_email: str, dealer_name: str, enquiry_data: dict, vehicle_info: dict):
    """Send email notification to dealer when enquiry is received. Non-blocking - failures are logged."""
    api_key = os.environ.get("SENDGRID_API_KEY", "")
    sender = os.environ.get("SENDER_EMAIL", "noreply@selectyourwheel.com")
    if not api_key or api_key == "SG_PLACEHOLDER_REPLACE_ME":
        logger.warning("SendGrid API key not configured - skipping email notification")
        return False
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail
        vehicle_title = f"{vehicle_info.get('make', '')} {vehicle_info.get('model', '')} ({vehicle_info.get('year', '')})"
        html = f"""
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#dc2626;padding:20px;text-align:center;">
                <h2 style="color:white;margin:0;">New Vehicle Enquiry</h2>
            </div>
            <div style="padding:24px;background:#f8fafc;border:1px solid #e2e8f0;">
                <p style="color:#475569;">Hi {dealer_name},</p>
                <p style="color:#475569;">You have a new enquiry about <strong>{vehicle_title}</strong>:</p>
                <div style="background:white;border:1px solid #e2e8f0;padding:16px;margin:16px 0;">
                    <p><strong>From:</strong> {enquiry_data.get('name', 'N/A')}</p>
                    <p><strong>Email:</strong> {enquiry_data.get('email', 'N/A')}</p>
                    <p><strong>Phone:</strong> {enquiry_data.get('phone', 'N/A')}</p>
                    <p><strong>Message:</strong> {enquiry_data.get('message', 'N/A')}</p>
                </div>
                <p style="color:#94a3b8;font-size:12px;">SelectYourWheel.com</p>
            </div>
        </div>
        """
        msg = Mail(from_email=sender, to_emails=dealer_email, subject=f"New Enquiry: {vehicle_title}", html_content=html)
        sg = SendGridAPIClient(api_key)
        sg.send(msg)
        logger.info(f"Enquiry email sent to {dealer_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send enquiry email: {e}")
        return False
# ---------- Pydantic Models ----------

class RegisterInput(BaseModel):
    email: str
    password: str
    name: str
    role: str = "user"  # user or dealer
    phone: Optional[str] = None
    dealer_name: Optional[str] = None
    location: Optional[str] = None

class LoginInput(BaseModel):
    email: str
    password: str

class EnquiryInput(BaseModel):
    vehicle_id: Optional[str] = None
    name: str
    email: str
    phone: Optional[str] = None
    message: str

class VehicleSearchParams(BaseModel):
    make: Optional[str] = None
    model: Optional[str] = None
    min_price: Optional[int] = None
    max_price: Optional[int] = None
    min_year: Optional[int] = None
    max_year: Optional[int] = None
    fuel_type: Optional[str] = None
    transmission: Optional[str] = None
    location: Optional[str] = None
    body_type: Optional[str] = None
    sort_by: Optional[str] = "newest"
    page: int = 1
    limit: int = 12

class VehicleInput(BaseModel):
    make: str
    model: str
    year: int
    price: int
    mileage: int
    fuel_type: str
    transmission: str
    body_type: str
    location: str
    color: str = ""
    engine: str = ""
    doors: int = 4
    description: str = ""
    images: List[str] = []
    featured: bool = False

# ---------- AUTH ROUTES ----------

@api_router.post("/auth/register")
async def register(input_data: RegisterInput, response: Response):
    email = input_data.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_doc = {
        "email": email,
        "password_hash": hash_password(input_data.password),
        "name": input_data.name,
        "role": input_data.role,
        "phone": input_data.phone,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    if input_data.role == "dealer":
        user_doc["dealer_name"] = input_data.dealer_name or input_data.name
        user_doc["location"] = input_data.location or ""
        user_doc["dealer_approved"] = False
    
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    set_auth_cookies(response, access_token, refresh_token)
    
    return {"id": user_id, "email": email, "name": input_data.name, "role": input_data.role}

@api_router.post("/auth/login")
async def login(input_data: LoginInput, request: Request, response: Response):
    email = input_data.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    
    # Brute force check
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5:
        lockout_until = attempt.get("locked_until")
        if lockout_until and datetime.now(timezone.utc).isoformat() < lockout_until:
            raise HTTPException(status_code=429, detail="Too many attempts. Try again in 15 minutes.")
    
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(input_data.password, user["password_hash"]):
        # Increment failed attempts
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"locked_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Clear failed attempts
    await db.login_attempts.delete_one({"identifier": identifier})
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    set_auth_cookies(response, access_token, refresh_token)
    
    return {"id": user_id, "email": email, "name": user.get("name", ""), "role": user.get("role", "user")}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return user

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        new_access = create_access_token(str(user["_id"]), user["email"])
        response.set_cookie(key="access_token", value=new_access, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# ---------- VEHICLE ROUTES ----------

def _build_search_query(make, model, min_price, max_price, min_year, max_year, fuel_type, transmission, location, body_type):
    """Build MongoDB query dict from search parameters."""
    query = {}
    if make:
        query["make"] = {"$regex": make, "$options": "i"}
    if model:
        query["model"] = {"$regex": model, "$options": "i"}
    price_filter = {}
    if min_price is not None:
        price_filter["$gte"] = min_price
    if max_price is not None:
        price_filter["$lte"] = max_price
    if price_filter:
        query["price"] = price_filter
    year_filter = {}
    if min_year is not None:
        year_filter["$gte"] = min_year
    if max_year is not None:
        year_filter["$lte"] = max_year
    if year_filter:
        query["year"] = year_filter
    if fuel_type:
        query["fuel_type"] = {"$regex": fuel_type, "$options": "i"}
    if transmission:
        query["transmission"] = {"$regex": transmission, "$options": "i"}
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    if body_type:
        query["body_type"] = {"$regex": body_type, "$options": "i"}
    return query

def _get_sort_order(sort_by):
    """Resolve sort key to MongoDB sort specification."""
    sort_map = {
        "newest": [("year", -1)],
        "oldest": [("year", 1)],
        "price_low": [("price", 1)],
        "price_high": [("price", -1)],
        "mileage_low": [("mileage", 1)],
    }
    return sort_map.get(sort_by, [("created_at", -1)])

@api_router.get("/vehicles")
async def search_vehicles(
    make: Optional[str] = None,
    model: Optional[str] = None,
    min_price: Optional[int] = None,
    max_price: Optional[int] = None,
    min_year: Optional[int] = None,
    max_year: Optional[int] = None,
    fuel_type: Optional[str] = None,
    transmission: Optional[str] = None,
    location: Optional[str] = None,
    body_type: Optional[str] = None,
    sort_by: Optional[str] = "newest",
    page: int = 1,
    limit: int = 12,
):
    query = _build_search_query(make, model, min_price, max_price, min_year, max_year, fuel_type, transmission, location, body_type)
    sort_order = _get_sort_order(sort_by)

    skip = (page - 1) * limit
    total = await db.vehicles.count_documents(query)
    vehicles = await db.vehicles.find(query, {"_id": 0}).sort(sort_order).skip(skip).limit(limit).to_list(limit)
    
    return {
        "vehicles": vehicles,
        "total": total,
        "page": page,
        "pages": (total + limit - 1) // limit if total > 0 else 1,
    }

@api_router.get("/vehicles/featured")
async def get_featured_vehicles():
    vehicles = await db.vehicles.find({"featured": True}, {"_id": 0}).limit(8).to_list(8)
    if len(vehicles) < 4:
        vehicles = await db.vehicles.find({}, {"_id": 0}).limit(8).to_list(8)
    return vehicles

@api_router.get("/vehicles/makes")
async def get_vehicle_makes():
    makes = await db.vehicles.distinct("make")
    return sorted(makes)

@api_router.get("/vehicles/models/{make}")
async def get_vehicle_models(make: str):
    models = await db.vehicles.distinct("model", {"make": {"$regex": make, "$options": "i"}})
    return sorted(models)

@api_router.get("/vehicles/locations")
async def get_vehicle_locations():
    locations = await db.vehicles.distinct("location")
    return sorted(locations)

@api_router.get("/vehicles/filters")
async def get_filter_options():
    makes = await db.vehicles.distinct("make")
    fuel_types = await db.vehicles.distinct("fuel_type")
    transmissions = await db.vehicles.distinct("transmission")
    body_types = await db.vehicles.distinct("body_type")
    locations = await db.vehicles.distinct("location")
    
    pipeline = [{"$group": {"_id": None, "min_price": {"$min": "$price"}, "max_price": {"$max": "$price"}, "min_year": {"$min": "$year"}, "max_year": {"$max": "$year"}}}]
    stats = await db.vehicles.aggregate(pipeline).to_list(1)
    stat = stats[0] if stats else {"min_price": 0, "max_price": 100000, "min_year": 2015, "max_year": 2025}
    
    return {
        "makes": sorted(makes),
        "fuel_types": sorted(fuel_types),
        "transmissions": sorted(transmissions),
        "body_types": sorted(body_types),
        "locations": sorted(locations),
        "price_range": {"min": stat.get("min_price", 0), "max": stat.get("max_price", 100000)},
        "year_range": {"min": stat.get("min_year", 2015), "max": stat.get("max_year", 2025)},
    }

@api_router.get("/vehicles/{vehicle_id}")
async def get_vehicle(vehicle_id: str):
    vehicle = await db.vehicles.find_one({"id": vehicle_id}, {"_id": 0})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@api_router.post("/vehicles/compare")
async def compare_vehicles(data: dict):
    ids = data.get("vehicle_ids", [])
    if len(ids) < 2 or len(ids) > 4:
        raise HTTPException(status_code=400, detail="Provide 2-4 vehicle IDs")
    vehicles = await db.vehicles.find({"id": {"$in": ids}}, {"_id": 0}).to_list(4)
    return vehicles

# ---------- DEALER ROUTES ----------

@api_router.get("/dealers")
async def get_dealers():
    dealers = await db.users.find({"role": "dealer"}, {"_id": 0, "password_hash": 0}).to_list(50)
    for d in dealers:
        if "_id" in d:
            del d["_id"]
    return dealers

@api_router.get("/dealers/{dealer_id}")
async def get_dealer(dealer_id: str):
    dealer = None
    try:
        dealer = await db.users.find_one({"_id": ObjectId(dealer_id), "role": "dealer"})
    except Exception:
        raise HTTPException(status_code=404, detail="Dealer not found")
    if not dealer:
        raise HTTPException(status_code=404, detail="Dealer not found")
    dealer["_id"] = str(dealer["_id"])
    dealer.pop("password_hash", None)
    
    # Get dealer's vehicles
    vehicles = await db.vehicles.find({"dealer_id": dealer_id}, {"_id": 0}).to_list(50)
    dealer["vehicles"] = vehicles
    return dealer

# ---------- ENQUIRY ROUTES ----------

@api_router.post("/enquiries")
async def create_enquiry(enquiry: EnquiryInput):
    doc = {
        "id": secrets.token_hex(8),
        "vehicle_id": enquiry.vehicle_id,
        "name": enquiry.name,
        "email": enquiry.email,
        "phone": enquiry.phone,
        "message": enquiry.message,
        "status": "new",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.enquiries.insert_one(doc)
    
    # Send email notification to dealer (non-blocking)
    if enquiry.vehicle_id:
        vehicle = await db.vehicles.find_one({"id": enquiry.vehicle_id}, {"_id": 0})
        if vehicle and vehicle.get("dealer_id"):
            try:
                dealer = await db.users.find_one({"_id": ObjectId(vehicle["dealer_id"])})
                if dealer:
                    send_enquiry_email(
                        dealer_email=dealer["email"],
                        dealer_name=dealer.get("dealer_name", dealer.get("name", "")),
                        enquiry_data={"name": enquiry.name, "email": enquiry.email, "phone": enquiry.phone, "message": enquiry.message},
                        vehicle_info=vehicle
                    )
            except Exception as e:
                logger.error(f"Email notification error: {e}")
    
    return {"message": "Enquiry submitted successfully", "id": doc["id"]}

@api_router.get("/enquiries")
async def get_enquiries(request: Request):
    user = await get_current_user(request)
    enquiries = []
    if user.get("role") == "admin":
        enquiries = await db.enquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    elif user.get("role") == "dealer":
        dealer_id = user["_id"]
        vehicle_ids = await db.vehicles.distinct("id", {"dealer_id": dealer_id})
        enquiries = await db.enquiries.find({"vehicle_id": {"$in": vehicle_ids}}, {"_id": 0}).sort("created_at", -1).to_list(100)
    else:
        enquiries = await db.enquiries.find({"email": user["email"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return enquiries

# ---------- SAVED VEHICLES ----------

@api_router.post("/saved-vehicles/{vehicle_id}")
async def save_vehicle(vehicle_id: str, request: Request):
    user = await get_current_user(request)
    existing = await db.saved_vehicles.find_one({"user_id": user["_id"], "vehicle_id": vehicle_id})
    if existing:
        await db.saved_vehicles.delete_one({"user_id": user["_id"], "vehicle_id": vehicle_id})
        return {"saved": False}
    await db.saved_vehicles.insert_one({"user_id": user["_id"], "vehicle_id": vehicle_id, "created_at": datetime.now(timezone.utc).isoformat()})
    return {"saved": True}

@api_router.get("/saved-vehicles")
async def get_saved_vehicles(request: Request):
    user = await get_current_user(request)
    saved = await db.saved_vehicles.find({"user_id": user["_id"]}, {"_id": 0}).to_list(100)
    vehicle_ids = [s["vehicle_id"] for s in saved]
    vehicles = await db.vehicles.find({"id": {"$in": vehicle_ids}}, {"_id": 0}).to_list(100)
    return vehicles

# ---------- DEALER VEHICLE MANAGEMENT ----------

@api_router.get("/dealer/vehicles")
async def get_dealer_vehicles(request: Request):
    user = await get_current_user(request)
    if user.get("role") not in ("dealer", "admin"):
        raise HTTPException(status_code=403, detail="Dealer access required")
    vehicles = await db.vehicles.find({"dealer_id": user["_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return vehicles

@api_router.post("/dealer/vehicles")
async def create_dealer_vehicle(vehicle: VehicleInput, request: Request):
    user = await get_current_user(request)
    if user.get("role") not in ("dealer", "admin"):
        raise HTTPException(status_code=403, detail="Dealer access required")
    
    vehicle_id = f"v{secrets.token_hex(6)}"
    doc = {
        "id": vehicle_id,
        "make": vehicle.make,
        "model": vehicle.model,
        "year": vehicle.year,
        "price": vehicle.price,
        "mileage": vehicle.mileage,
        "fuel_type": vehicle.fuel_type,
        "transmission": vehicle.transmission,
        "body_type": vehicle.body_type,
        "location": vehicle.location,
        "color": vehicle.color,
        "engine": vehicle.engine,
        "doors": vehicle.doors,
        "description": vehicle.description,
        "images": vehicle.images,
        "featured": False,
        "dealer_id": user["_id"],
        "dealer_name": user.get("dealer_name", user.get("name", "")),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.vehicles.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/dealer/vehicles/{vehicle_id}")
async def update_dealer_vehicle(vehicle_id: str, vehicle: VehicleInput, request: Request):
    user = await get_current_user(request)
    if user.get("role") not in ("dealer", "admin"):
        raise HTTPException(status_code=403, detail="Dealer access required")
    
    existing = await db.vehicles.find_one({"id": vehicle_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if existing.get("dealer_id") != user["_id"] and user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not your vehicle")
    
    update_data = {
        "make": vehicle.make,
        "model": vehicle.model,
        "year": vehicle.year,
        "price": vehicle.price,
        "mileage": vehicle.mileage,
        "fuel_type": vehicle.fuel_type,
        "transmission": vehicle.transmission,
        "body_type": vehicle.body_type,
        "location": vehicle.location,
        "color": vehicle.color,
        "engine": vehicle.engine,
        "doors": vehicle.doors,
        "description": vehicle.description,
        "images": vehicle.images,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.vehicles.update_one({"id": vehicle_id}, {"$set": update_data})
    return {"message": "Vehicle updated", "id": vehicle_id}

@api_router.delete("/dealer/vehicles/{vehicle_id}")
async def delete_dealer_vehicle(vehicle_id: str, request: Request):
    user = await get_current_user(request)
    if user.get("role") not in ("dealer", "admin"):
        raise HTTPException(status_code=403, detail="Dealer access required")
    
    existing = await db.vehicles.find_one({"id": vehicle_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if existing.get("dealer_id") != user["_id"] and user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not your vehicle")
    
    await db.vehicles.delete_one({"id": vehicle_id})
    await db.enquiries.delete_many({"vehicle_id": vehicle_id})
    return {"message": "Vehicle deleted", "id": vehicle_id}

@api_router.get("/dealer/enquiries")
async def get_dealer_enquiries(request: Request):
    user = await get_current_user(request)
    if user.get("role") not in ("dealer", "admin"):
        raise HTTPException(status_code=403, detail="Dealer access required")
    
    vehicle_ids = await db.vehicles.distinct("id", {"dealer_id": user["_id"]})
    enquiries = await db.enquiries.find({"vehicle_id": {"$in": vehicle_ids}}, {"_id": 0}).sort("created_at", -1).to_list(200)
    
    # Enrich with vehicle info
    for enq in enquiries:
        if enq.get("vehicle_id"):
            v = await db.vehicles.find_one({"id": enq["vehicle_id"]}, {"_id": 0, "make": 1, "model": 1, "year": 1})
            if v:
                enq["vehicle_title"] = f"{v.get('make', '')} {v.get('model', '')} ({v.get('year', '')})"
    return enquiries

# ---------- IMAGE UPLOAD ----------

@api_router.post("/upload/image")
async def upload_image(file: UploadFile = File(...), request: Request = None):
    if request:
        try:
            user = await get_current_user(request)
        except HTTPException:
            user = {"_id": "anonymous"}
    else:
        user = {"_id": "anonymous"}
    
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"File type {file.content_type} not allowed")
    
    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    file_uuid = str(uuid_mod.uuid4())
    path = f"{APP_NAME}/uploads/{user['_id']}/{file_uuid}.{ext}"
    
    try:
        result = put_object(path, data, file.content_type or "image/jpeg")
        # Store reference in DB
        file_doc = {
            "id": file_uuid,
            "storage_path": result["path"],
            "original_filename": file.filename,
            "content_type": file.content_type,
            "size": result.get("size", len(data)),
            "user_id": user["_id"],
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.files.insert_one(file_doc)
        # Return a URL that can be used to serve the image
        return {
            "url": f"/api/files/{result['path']}",
            "path": result["path"],
            "id": file_uuid,
            "filename": file.filename,
        }
    except Exception as e:
        logger.error(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail="Upload failed")

@api_router.get("/files/{path:path}")
async def serve_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    try:
        data, content_type = get_object(path)
        return Response(content=data, media_type=record.get("content_type", content_type))
    except Exception as e:
        logger.error(f"File retrieval error: {e}")
        raise HTTPException(status_code=404, detail="File not found")

# ---------- STATS ----------

@api_router.get("/stats")
async def get_stats():
    total_vehicles = await db.vehicles.count_documents({})
    total_dealers = await db.users.count_documents({"role": "dealer"})
    total_makes = len(await db.vehicles.distinct("make"))
    return {"total_vehicles": total_vehicles, "total_dealers": total_dealers, "total_makes": total_makes}

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.environ.get("FRONTEND_URL", "http://localhost:3000"),
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ---------- SEED DATA ----------

SEED_VEHICLES = [
    {"id": "v001", "make": "BMW", "model": "3 Series", "year": 2023, "price": 38995, "mileage": 12500, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "Saloon", "location": "London", "color": "Alpine White", "engine": "2.0L Turbo", "doors": 4, "description": "Stunning BMW 3 Series in Alpine White with M Sport package. Full BMW service history, one owner from new.", "images": ["https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800", "https://images.unsplash.com/photo-1556189250-72ba954cfc2b?w=800"], "featured": True, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-01-15"},
    {"id": "v002", "make": "Mercedes-Benz", "model": "C-Class", "year": 2024, "price": 42500, "mileage": 5200, "fuel_type": "Diesel", "transmission": "Automatic", "body_type": "Saloon", "location": "Manchester", "color": "Obsidian Black", "engine": "2.0L CDI", "doors": 4, "description": "Nearly new Mercedes C-Class with AMG Line trim. Loaded with tech including MBUX system.", "images": ["https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800", "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800"], "featured": True, "dealer_id": "dealer2", "dealer_name": "Star Motors Manchester", "created_at": "2025-02-01"},
    {"id": "v003", "make": "Audi", "model": "A4", "year": 2023, "price": 35750, "mileage": 18000, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "Saloon", "location": "Birmingham", "color": "Mythos Black", "engine": "2.0 TFSI", "doors": 4, "description": "Audi A4 S Line with Virtual Cockpit, Matrix LED headlights, and Bang & Olufsen sound.", "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800", "https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=800"], "featured": True, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-01-20"},
    {"id": "v004", "make": "Toyota", "model": "RAV4", "year": 2024, "price": 34995, "mileage": 3200, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "SUV", "location": "Leeds", "color": "Dynamic Blue", "engine": "2.5L Hybrid", "doors": 5, "description": "Brand new shape Toyota RAV4 Hybrid. Exceptional fuel economy with AWD capability.", "images": ["https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800", "https://images.unsplash.com/photo-1568844293986-8d0400f4e36b?w=800"], "featured": True, "dealer_id": "dealer3", "dealer_name": "City Toyota Leeds", "created_at": "2025-02-10"},
    {"id": "v005", "make": "Volkswagen", "model": "Golf", "year": 2023, "price": 26500, "mileage": 15800, "fuel_type": "Petrol", "transmission": "Manual", "body_type": "Hatchback", "location": "Bristol", "color": "Kings Red", "engine": "1.5 TSI", "doors": 5, "description": "VW Golf R-Line with digital cockpit, adaptive cruise, and panoramic roof.", "images": ["https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800"], "featured": True, "dealer_id": "dealer4", "dealer_name": "Bristol VW Centre", "created_at": "2025-01-25"},
    {"id": "v006", "make": "Ford", "model": "Mustang", "year": 2022, "price": 45000, "mileage": 22000, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "Coupe", "location": "London", "color": "Race Red", "engine": "5.0L V8", "doors": 2, "description": "Iconic Ford Mustang GT with the legendary 5.0L V8. Incredible sound and performance.", "images": ["https://images.unsplash.com/photo-1584345604476-8ec5f82d661f?w=800", "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800"], "featured": True, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-01-10"},
    {"id": "v007", "make": "Tesla", "model": "Model 3", "year": 2024, "price": 39990, "mileage": 1200, "fuel_type": "Electric", "transmission": "Automatic", "body_type": "Saloon", "location": "Edinburgh", "color": "Pearl White", "engine": "Electric", "doors": 4, "description": "Tesla Model 3 Long Range with Autopilot. Over 350 miles range. Immaculate condition.", "images": ["https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800"], "featured": True, "dealer_id": "dealer5", "dealer_name": "EV Direct Edinburgh", "created_at": "2025-02-15"},
    {"id": "v008", "make": "Range Rover", "model": "Sport", "year": 2023, "price": 72500, "mileage": 14000, "fuel_type": "Diesel", "transmission": "Automatic", "body_type": "SUV", "location": "London", "color": "Santorini Black", "engine": "3.0L D300", "doors": 5, "description": "Range Rover Sport D300 HSE Dynamic with air suspension and meridian surround sound.", "images": ["https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=800"], "featured": True, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-01-28"},
    {"id": "v009", "make": "Honda", "model": "Civic", "year": 2024, "price": 28750, "mileage": 6500, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "Hatchback", "location": "Manchester", "color": "Crystal Black", "engine": "2.0L e:HEV", "doors": 5, "description": "All-new Honda Civic e:HEV with advanced hybrid tech. Sporty, efficient, and tech-laden.", "images": ["https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=800"], "featured": False, "dealer_id": "dealer2", "dealer_name": "Star Motors Manchester", "created_at": "2025-02-05"},
    {"id": "v010", "make": "Porsche", "model": "911", "year": 2022, "price": 98500, "mileage": 8500, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "Coupe", "location": "London", "color": "GT Silver", "engine": "3.0L Twin-Turbo", "doors": 2, "description": "Porsche 911 Carrera S with Sport Chrono package. PDK gearbox. Truly exceptional.", "images": ["https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800"], "featured": False, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-01-05"},
    {"id": "v011", "make": "Nissan", "model": "Qashqai", "year": 2024, "price": 31200, "mileage": 4800, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "SUV", "location": "Glasgow", "color": "Magnetic Blue", "engine": "1.3L DIG-T", "doors": 5, "description": "Nissan Qashqai Tekna+ with ProPILOT assist, 360 cameras, and heated leather seats.", "images": ["https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800"], "featured": False, "dealer_id": "dealer6", "dealer_name": "Glasgow Nissan", "created_at": "2025-02-12"},
    {"id": "v012", "make": "BMW", "model": "X5", "year": 2023, "price": 62000, "mileage": 11000, "fuel_type": "Diesel", "transmission": "Automatic", "body_type": "SUV", "location": "London", "color": "Phytonic Blue", "engine": "3.0L xDrive30d", "doors": 5, "description": "BMW X5 M Sport with panoramic glass roof, Harman Kardon audio, and 22-inch alloys.", "images": ["https://images.unsplash.com/photo-1556189250-72ba954cfc2b?w=800"], "featured": False, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-01-18"},
    {"id": "v013", "make": "Mercedes-Benz", "model": "GLE", "year": 2024, "price": 68000, "mileage": 3500, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "SUV", "location": "Birmingham", "color": "Selenite Grey", "engine": "3.0L EQ Boost", "doors": 5, "description": "Mercedes GLE 450 4MATIC with mild hybrid tech. Luxurious interior with MBUX.", "images": ["https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800"], "featured": False, "dealer_id": "dealer2", "dealer_name": "Star Motors Manchester", "created_at": "2025-02-08"},
    {"id": "v014", "make": "Audi", "model": "Q5", "year": 2023, "price": 48500, "mileage": 16200, "fuel_type": "Diesel", "transmission": "Automatic", "body_type": "SUV", "location": "Leeds", "color": "Glacier White", "engine": "2.0 TDI Quattro", "doors": 5, "description": "Audi Q5 S Line with quattro all-wheel drive. Excellent condition, full Audi history.", "images": ["https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=800"], "featured": False, "dealer_id": "dealer3", "dealer_name": "City Toyota Leeds", "created_at": "2025-01-22"},
    {"id": "v015", "make": "Volkswagen", "model": "Tiguan", "year": 2024, "price": 36800, "mileage": 7500, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "SUV", "location": "Bristol", "color": "Oryx White", "engine": "1.5 TSI", "doors": 5, "description": "VW Tiguan Elegance with panoramic sunroof, matrix IQ.Light, and Travel Assist.", "images": ["https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800"], "featured": False, "dealer_id": "dealer4", "dealer_name": "Bristol VW Centre", "created_at": "2025-02-03"},
    {"id": "v016", "make": "Ford", "model": "Focus", "year": 2023, "price": 22500, "mileage": 19500, "fuel_type": "Petrol", "transmission": "Manual", "body_type": "Hatchback", "location": "Manchester", "color": "Magnetic Grey", "engine": "1.0L EcoBoost", "doors": 5, "description": "Ford Focus ST-Line X with B&O audio, heads-up display, and wireless charging.", "images": ["https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800"], "featured": False, "dealer_id": "dealer2", "dealer_name": "Star Motors Manchester", "created_at": "2025-01-30"},
    {"id": "v017", "make": "Hyundai", "model": "Tucson", "year": 2024, "price": 33500, "mileage": 5800, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "SUV", "location": "Edinburgh", "color": "Shadow Grey", "engine": "1.6L HEV", "doors": 5, "description": "Hyundai Tucson Hybrid Ultimate with parametric design, Bose audio, and HTRAC AWD.", "images": ["https://images.unsplash.com/photo-1568844293986-8d0400f4e36b?w=800"], "featured": False, "dealer_id": "dealer5", "dealer_name": "EV Direct Edinburgh", "created_at": "2025-02-14"},
    {"id": "v018", "make": "Kia", "model": "EV6", "year": 2024, "price": 47990, "mileage": 2100, "fuel_type": "Electric", "transmission": "Automatic", "body_type": "SUV", "location": "London", "color": "Yacht Blue", "engine": "Electric AWD", "doors": 5, "description": "Kia EV6 GT-Line S AWD with 800V ultra-fast charging. Stunning design and performance.", "images": ["https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800"], "featured": False, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-02-11"},
    {"id": "v019", "make": "Volvo", "model": "XC60", "year": 2023, "price": 45900, "mileage": 13500, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "SUV", "location": "Glasgow", "color": "Crystal White", "engine": "2.0L T6 PHEV", "doors": 5, "description": "Volvo XC60 Recharge T6 with plug-in hybrid. Swedish luxury meets sustainability.", "images": ["https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=800"], "featured": False, "dealer_id": "dealer6", "dealer_name": "Glasgow Nissan", "created_at": "2025-01-08"},
    {"id": "v020", "make": "Toyota", "model": "Corolla", "year": 2024, "price": 27500, "mileage": 4200, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "Hatchback", "location": "Leeds", "color": "Scarlet Flare", "engine": "2.0L Hybrid", "doors": 5, "description": "Toyota Corolla GR Sport Hybrid with sporty styling and exceptional reliability.", "images": ["https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=800"], "featured": False, "dealer_id": "dealer3", "dealer_name": "City Toyota Leeds", "created_at": "2025-02-07"},
    {"id": "v021", "make": "BMW", "model": "M4", "year": 2023, "price": 68500, "mileage": 7800, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "Coupe", "location": "London", "color": "Isle of Man Green", "engine": "3.0L Twin-Turbo", "doors": 2, "description": "BMW M4 Competition with 510hp twin-turbo inline six. Carbon bucket seats, M diff.", "images": ["https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800"], "featured": False, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-01-12"},
    {"id": "v022", "make": "Mercedes-Benz", "model": "A-Class", "year": 2023, "price": 29500, "mileage": 14200, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "Hatchback", "location": "Bristol", "color": "Mountain Grey", "engine": "1.3L Turbo", "doors": 5, "description": "Mercedes A-Class AMG Line with ambient lighting, MBUX, and premium plus pack.", "images": ["https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800"], "featured": False, "dealer_id": "dealer4", "dealer_name": "Bristol VW Centre", "created_at": "2025-02-02"},
    {"id": "v023", "make": "Jaguar", "model": "F-PACE", "year": 2023, "price": 52800, "mileage": 16500, "fuel_type": "Diesel", "transmission": "Automatic", "body_type": "SUV", "location": "Edinburgh", "color": "Firenze Red", "engine": "2.0L D200", "doors": 5, "description": "Jaguar F-PACE R-Dynamic S with meridian audio, adaptive dynamics, and Pivi Pro.", "images": ["https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=800"], "featured": False, "dealer_id": "dealer5", "dealer_name": "EV Direct Edinburgh", "created_at": "2025-01-14"},
    {"id": "v024", "make": "Mazda", "model": "CX-5", "year": 2024, "price": 34200, "mileage": 6800, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "SUV", "location": "Manchester", "color": "Soul Red Crystal", "engine": "2.5L Skyactiv-G", "doors": 5, "description": "Mazda CX-5 GT Sport with Kodo design, head-up display, and Bose sound system.", "images": ["https://images.unsplash.com/photo-1568844293986-8d0400f4e36b?w=800"], "featured": False, "dealer_id": "dealer2", "dealer_name": "Star Motors Manchester", "created_at": "2025-02-09"},
    {"id": "v025", "make": "Peugeot", "model": "3008", "year": 2024, "price": 32400, "mileage": 5100, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "SUV", "location": "Birmingham", "color": "Elixir Red", "engine": "1.6L PHEV", "doors": 5, "description": "Peugeot 3008 GT Hybrid with i-Cockpit, Night Vision, and focal premium audio.", "images": ["https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800"], "featured": False, "dealer_id": "dealer3", "dealer_name": "City Toyota Leeds", "created_at": "2025-02-06"},
    {"id": "v026", "make": "MINI", "model": "Cooper S", "year": 2024, "price": 29900, "mileage": 3800, "fuel_type": "Petrol", "transmission": "Automatic", "body_type": "Hatchback", "location": "London", "color": "British Racing Green", "engine": "2.0L Turbo", "doors": 3, "description": "New MINI Cooper S with OLED circular display, union jack tail lights, and go-kart handling.", "images": ["https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800"], "featured": False, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-02-13"},
    {"id": "v027", "make": "Skoda", "model": "Octavia", "year": 2023, "price": 24800, "mileage": 21000, "fuel_type": "Diesel", "transmission": "Manual", "body_type": "Estate", "location": "Glasgow", "color": "Moon White", "engine": "2.0 TDI", "doors": 5, "description": "Skoda Octavia SE L Estate with huge boot space, virtual cockpit, and Columbus nav.", "images": ["https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800"], "featured": False, "dealer_id": "dealer6", "dealer_name": "Glasgow Nissan", "created_at": "2025-01-16"},
    {"id": "v028", "make": "Lexus", "model": "NX", "year": 2024, "price": 46500, "mileage": 4500, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "SUV", "location": "London", "color": "Sonic Chrome", "engine": "2.5L Hybrid", "doors": 5, "description": "Lexus NX 350h F Sport with Mark Levinson audio and 14-inch touchscreen.", "images": ["https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=800"], "featured": False, "dealer_id": "dealer1", "dealer_name": "Premium Motors London", "created_at": "2025-02-04"},
    {"id": "v029", "make": "Fiat", "model": "500e", "year": 2024, "price": 27500, "mileage": 1800, "fuel_type": "Electric", "transmission": "Automatic", "body_type": "Hatchback", "location": "Bristol", "color": "Mineral Grey", "engine": "Electric", "doors": 3, "description": "Fiat 500e La Prima with full electric powertrain. Retro styling meets zero emissions.", "images": ["https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800"], "featured": False, "dealer_id": "dealer4", "dealer_name": "Bristol VW Centre", "created_at": "2025-02-16"},
    {"id": "v030", "make": "Renault", "model": "Arkana", "year": 2023, "price": 28900, "mileage": 12500, "fuel_type": "Hybrid", "transmission": "Automatic", "body_type": "SUV", "location": "Leeds", "color": "Flame Red", "engine": "1.6L E-TECH", "doors": 5, "description": "Renault Arkana R.S. Line with coupe-SUV styling, E-TECH hybrid, and Multi-Sense.", "images": ["https://images.unsplash.com/photo-1568844293986-8d0400f4e36b?w=800"], "featured": False, "dealer_id": "dealer3", "dealer_name": "City Toyota Leeds", "created_at": "2025-01-20"},
]

SEED_DEALERS = [
    {"email": "dealer1@motors.com", "password_hash": "", "name": "James Harrison", "role": "dealer", "dealer_name": "Premium Motors London", "location": "London", "phone": "020 7946 0123", "dealer_approved": True, "created_at": "2024-06-01"},
    {"email": "dealer2@motors.com", "password_hash": "", "name": "Sarah Mitchell", "role": "dealer", "dealer_name": "Star Motors Manchester", "location": "Manchester", "phone": "0161 496 0456", "dealer_approved": True, "created_at": "2024-07-15"},
    {"email": "dealer3@motors.com", "password_hash": "", "name": "David Chen", "role": "dealer", "dealer_name": "City Toyota Leeds", "location": "Leeds", "phone": "0113 496 0789", "dealer_approved": True, "created_at": "2024-08-01"},
    {"email": "dealer4@motors.com", "password_hash": "", "name": "Emma Wilson", "role": "dealer", "dealer_name": "Bristol VW Centre", "location": "Bristol", "phone": "0117 496 0321", "dealer_approved": True, "created_at": "2024-09-10"},
    {"email": "dealer5@motors.com", "password_hash": "", "name": "Robert MacLeod", "role": "dealer", "dealer_name": "EV Direct Edinburgh", "location": "Edinburgh", "phone": "0131 496 0654", "dealer_approved": True, "created_at": "2024-10-05"},
    {"email": "dealer6@motors.com", "password_hash": "", "name": "Fiona Campbell", "role": "dealer", "dealer_name": "Glasgow Nissan", "location": "Glasgow", "phone": "0141 496 0987", "dealer_approved": True, "created_at": "2024-11-20"},
]

async def seed_data():
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@selectyourwheel.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin123!")
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Admin user seeded")
    elif not verify_password(admin_password, existing_admin["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
    
    # Seed dealers
    for dealer in SEED_DEALERS:
        existing = await db.users.find_one({"email": dealer["email"]})
        if not existing:
            dealer["password_hash"] = hash_password("Dealer123!")
            await db.users.insert_one(dealer.copy())
    
    # Seed vehicles
    existing_count = await db.vehicles.count_documents({})
    if existing_count == 0:
        # Map dealer names to actual dealer IDs
        for v in SEED_VEHICLES:
            dealer = await db.users.find_one({"email": f"{v['dealer_id']}@motors.com"})
            if dealer:
                v["dealer_id"] = str(dealer["_id"])
        await db.vehicles.insert_many([v.copy() for v in SEED_VEHICLES])
        logger.info(f"Seeded {len(SEED_VEHICLES)} vehicles")
    
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.vehicles.create_index("id", unique=True)
    await db.vehicles.create_index([("make", 1), ("model", 1)])
    await db.vehicles.create_index("price")
    await db.vehicles.create_index("year")
    await db.login_attempts.create_index("identifier")
    
    # Write test credentials
    creds_dir = Path("/app/memory")
    creds_dir.mkdir(exist_ok=True)
    with open(creds_dir / "test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write(f"## Admin\n- Email: {admin_email}\n- Password: {admin_password}\n- Role: admin\n\n")
        f.write("## Test Dealer\n- Email: dealer1@motors.com\n- Password: Dealer123!\n- Role: dealer\n\n")
        f.write("## Auth Endpoints\n- POST /api/auth/register\n- POST /api/auth/login\n- POST /api/auth/logout\n- GET /api/auth/me\n- POST /api/auth/refresh\n")

@app.on_event("startup")
async def startup():
    await seed_data()
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.warning(f"Storage init deferred: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
