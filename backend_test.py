import requests
import sys
import json
from datetime import datetime

class CarMarketplaceAPITester:
    def __init__(self, base_url="https://car-finder-88.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_token = None
        self.dealer_token = None
        self.user_token = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, cookies=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {method} {url}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers, cookies=cookies)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers, cookies=cookies)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers, cookies=cookies)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers, cookies=cookies)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_auth_flows(self):
        """Test authentication endpoints"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION FLOWS")
        print("="*50)

        # Test admin login
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@selectyourwheel.com", "password": "Admin123!"}
        )
        if success:
            print("   Admin login successful")
        
        # Test dealer login
        success, response = self.run_test(
            "Dealer Login",
            "POST",
            "auth/login",
            200,
            data={"email": "dealer1@motors.com", "password": "Dealer123!"}
        )
        if success:
            print("   Dealer login successful")

        # Test invalid login
        self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"email": "invalid@test.com", "password": "wrongpass"}
        )

        # Test user registration
        test_email = f"testuser_{datetime.now().strftime('%H%M%S')}@test.com"
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!",
                "name": "Test User",
                "role": "user"
            }
        )

        # Test dealer registration
        dealer_email = f"testdealer_{datetime.now().strftime('%H%M%S')}@test.com"
        success, response = self.run_test(
            "Dealer Registration",
            "POST",
            "auth/register",
            200,
            data={
                "email": dealer_email,
                "password": "TestPass123!",
                "name": "Test Dealer",
                "role": "dealer",
                "dealer_name": "Test Motors",
                "location": "Test City"
            }
        )

        # Test duplicate email registration
        self.run_test(
            "Duplicate Email Registration",
            "POST",
            "auth/register",
            400,
            data={
                "email": "admin@selectyourwheel.com",
                "password": "TestPass123!",
                "name": "Duplicate User",
                "role": "user"
            }
        )

    def test_vehicle_endpoints(self):
        """Test vehicle-related endpoints"""
        print("\n" + "="*50)
        print("TESTING VEHICLE ENDPOINTS")
        print("="*50)

        # Test get all vehicles
        success, response = self.run_test(
            "Get All Vehicles",
            "GET",
            "vehicles",
            200
        )
        if success and response.get('vehicles'):
            print(f"   Found {len(response['vehicles'])} vehicles")

        # Test featured vehicles
        success, response = self.run_test(
            "Get Featured Vehicles",
            "GET",
            "vehicles/featured",
            200
        )
        if success:
            print(f"   Found {len(response)} featured vehicles")

        # Test vehicle search with filters
        success, response = self.run_test(
            "Search Vehicles with Make Filter",
            "GET",
            "vehicles?make=BMW&limit=5",
            200
        )
        if success:
            print(f"   Found {response.get('total', 0)} BMW vehicles")

        # Test vehicle search with price filter
        success, response = self.run_test(
            "Search Vehicles with Price Filter",
            "GET",
            "vehicles?min_price=30000&max_price=50000",
            200
        )
        if success:
            print(f"   Found {response.get('total', 0)} vehicles in price range")

        # Test get specific vehicle
        success, response = self.run_test(
            "Get Vehicle by ID",
            "GET",
            "vehicles/v001",
            200
        )
        if success:
            print(f"   Vehicle: {response.get('make')} {response.get('model')}")

        # Test get non-existent vehicle
        self.run_test(
            "Get Non-existent Vehicle",
            "GET",
            "vehicles/nonexistent",
            404
        )

        # Test vehicle makes
        success, response = self.run_test(
            "Get Vehicle Makes",
            "GET",
            "vehicles/makes",
            200
        )
        if success:
            print(f"   Found {len(response)} makes")

        # Test vehicle models for BMW
        success, response = self.run_test(
            "Get BMW Models",
            "GET",
            "vehicles/models/BMW",
            200
        )
        if success:
            print(f"   Found {len(response)} BMW models")

        # Test vehicle locations
        success, response = self.run_test(
            "Get Vehicle Locations",
            "GET",
            "vehicles/locations",
            200
        )
        if success:
            print(f"   Found {len(response)} locations")

        # Test filter options
        success, response = self.run_test(
            "Get Filter Options",
            "GET",
            "vehicles/filters",
            200
        )
        if success:
            print(f"   Filter options loaded successfully")

        # Test vehicle comparison
        success, response = self.run_test(
            "Compare Vehicles",
            "POST",
            "vehicles/compare",
            200,
            data={"vehicle_ids": ["v001", "v002"]}
        )
        if success:
            print(f"   Compared {len(response)} vehicles")

        # Test invalid comparison (too few vehicles)
        self.run_test(
            "Invalid Comparison (Too Few)",
            "POST",
            "vehicles/compare",
            400,
            data={"vehicle_ids": ["v001"]}
        )

    def test_dealer_endpoints(self):
        """Test dealer-related endpoints"""
        print("\n" + "="*50)
        print("TESTING DEALER ENDPOINTS")
        print("="*50)

        # Test get all dealers
        success, response = self.run_test(
            "Get All Dealers",
            "GET",
            "dealers",
            200
        )
        if success:
            print(f"   Found {len(response)} dealers")

    def test_enquiry_endpoints(self):
        """Test enquiry-related endpoints"""
        print("\n" + "="*50)
        print("TESTING ENQUIRY ENDPOINTS")
        print("="*50)

        # Test create enquiry
        success, response = self.run_test(
            "Create Vehicle Enquiry",
            "POST",
            "enquiries",
            200,
            data={
                "vehicle_id": "v001",
                "name": "Test User",
                "email": "test@example.com",
                "phone": "1234567890",
                "message": "I'm interested in this vehicle"
            }
        )
        if success:
            print(f"   Enquiry created with ID: {response.get('id')}")

        # Test create general enquiry
        success, response = self.run_test(
            "Create General Enquiry",
            "POST",
            "enquiries",
            200,
            data={
                "name": "Test User",
                "email": "test@example.com",
                "message": "General inquiry about services"
            }
        )

        # Test invalid enquiry (missing required fields)
        self.run_test(
            "Invalid Enquiry (Missing Fields)",
            "POST",
            "enquiries",
            422,
            data={
                "name": "Test User"
                # Missing email and message
            }
        )

    def test_stats_endpoint(self):
        """Test stats endpoint"""
        print("\n" + "="*50)
        print("TESTING STATS ENDPOINT")
        print("="*50)

        success, response = self.run_test(
            "Get Stats",
            "GET",
            "stats",
            200
        )
        if success:
            print(f"   Total vehicles: {response.get('total_vehicles')}")
            print(f"   Total dealers: {response.get('total_dealers')}")
            print(f"   Total makes: {response.get('total_makes')}")

    def test_dealer_vehicle_crud(self):
        """Test dealer vehicle CRUD operations (P1 features)"""
        print("\n" + "="*50)
        print("TESTING DEALER VEHICLE CRUD (P1 FEATURES)")
        print("="*50)

        # Login as dealer first
        success, response = self.run_test(
            "Dealer Login for CRUD Tests",
            "POST",
            "auth/login",
            200,
            data={"email": "dealer1@motors.com", "password": "Dealer123!"}
        )

        if not success:
            print("❌ Cannot test dealer CRUD without authentication")
            return

        # Test get dealer's vehicles
        success, response = self.run_test(
            "Get Dealer's Own Vehicles",
            "GET",
            "dealer/vehicles",
            200
        )
        if success:
            initial_count = len(response)
            print(f"   Dealer has {initial_count} vehicles initially")

        # Test create new vehicle
        test_vehicle = {
            "make": "Test",
            "model": "Vehicle",
            "year": 2024,
            "price": 25000,
            "mileage": 1000,
            "fuel_type": "Petrol",
            "transmission": "Automatic",
            "body_type": "Hatchback",
            "location": "Test City",
            "color": "Red",
            "engine": "1.0L Test",
            "doors": 5,
            "description": "Test vehicle for API testing",
            "images": ["https://example.com/test-image.jpg"]
        }

        success, response = self.run_test(
            "Create New Vehicle",
            "POST",
            "dealer/vehicles",
            200,
            data=test_vehicle
        )
        
        created_vehicle_id = None
        if success:
            created_vehicle_id = response.get('id')
            print(f"   Created vehicle with ID: {created_vehicle_id}")

        # Test get dealer vehicles again to verify creation
        success, response = self.run_test(
            "Verify Vehicle Creation",
            "GET",
            "dealer/vehicles",
            200
        )
        if success:
            new_count = len(response)
            print(f"   Dealer now has {new_count} vehicles")

        # Test update vehicle
        if created_vehicle_id:
            updated_vehicle = test_vehicle.copy()
            updated_vehicle["price"] = 26000
            updated_vehicle["description"] = "Updated test vehicle"
            
            success, response = self.run_test(
                "Update Vehicle",
                "PUT",
                f"dealer/vehicles/{created_vehicle_id}",
                200,
                data=updated_vehicle
            )

        # Test delete vehicle
        if created_vehicle_id:
            success, response = self.run_test(
                "Delete Vehicle",
                "DELETE",
                f"dealer/vehicles/{created_vehicle_id}",
                200
            )

        # Test get dealer enquiries
        success, response = self.run_test(
            "Get Dealer Enquiries",
            "GET",
            "dealer/enquiries",
            200
        )
        if success:
            print(f"   Found {len(response)} enquiries for dealer")

        # Test unauthorized access (try to access without dealer role)
        self.run_test(
            "Logout Dealer",
            "POST",
            "auth/logout",
            200
        )

        # Test accessing dealer endpoints without auth
        self.run_test(
            "Access Dealer Vehicles (No Auth)",
            "GET",
            "dealer/vehicles",
            401
        )

    def test_image_upload(self):
        """Test image upload functionality"""
        print("\n" + "="*50)
        print("TESTING IMAGE UPLOAD (P1 FEATURES)")
        print("="*50)

        # Login as dealer first
        success, response = self.run_test(
            "Dealer Login for Upload Tests",
            "POST",
            "auth/login",
            200,
            data={"email": "dealer1@motors.com", "password": "Dealer123!"}
        )

        if not success:
            print("❌ Cannot test image upload without authentication")
            return

        # Test image upload endpoint (we'll simulate with a small text file)
        import io
        import requests
        
        try:
            # Create a small test file
            test_file_content = b"fake image content for testing"
            files = {'file': ('test.jpg', io.BytesIO(test_file_content), 'image/jpeg')}
            
            url = f"{self.base_url}/api/upload/image"
            response = self.session.post(url, files=files)
            
            self.tests_run += 1
            print(f"\n🔍 Testing Image Upload...")
            print(f"   URL: POST {url}")
            
            if response.status_code == 200:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                result = response.json()
                print(f"   Upload result: {result.get('url', 'No URL returned')}")
            else:
                print(f"❌ Failed - Expected 200, got {response.status_code}")
                print(f"   Error: {response.text[:200]}")
                
        except Exception as e:
            print(f"❌ Image upload test failed: {str(e)}")

    def test_enquiry_email_integration(self):
        """Test enquiry email notification (should log warning with placeholder key)"""
        print("\n" + "="*50)
        print("TESTING ENQUIRY EMAIL INTEGRATION")
        print("="*50)

        # Test create enquiry for a vehicle (should trigger email attempt)
        success, response = self.run_test(
            "Create Enquiry with Email Notification",
            "POST",
            "enquiries",
            200,
            data={
                "vehicle_id": "v001",  # BMW 3 Series from dealer1
                "name": "Test Customer",
                "email": "customer@test.com",
                "phone": "1234567890",
                "message": "I'm interested in this BMW. Please contact me."
            }
        )
        if success:
            print(f"   Enquiry created - should trigger email notification attempt")
            print(f"   (With placeholder SendGrid key, should log warning instead of sending)")

    def test_protected_endpoints(self):
        """Test protected endpoints that require authentication"""
        print("\n" + "="*50)
        print("TESTING PROTECTED ENDPOINTS")
        print("="*50)

        # Test accessing protected endpoint without auth
        self.run_test(
            "Access Protected Endpoint (No Auth)",
            "GET",
            "auth/me",
            401
        )

        # Login as dealer first
        success, response = self.run_test(
            "Dealer Login for Protected Tests",
            "POST",
            "auth/login",
            200,
            data={"email": "dealer1@motors.com", "password": "Dealer123!"}
        )

        if success:
            # Test /auth/me endpoint
            self.run_test(
                "Get Current User Info",
                "GET",
                "auth/me",
                200
            )

            # Test get enquiries (dealer should see their enquiries)
            self.run_test(
                "Get Dealer Enquiries",
                "GET",
                "enquiries",
                200
            )

            # Test logout
            self.run_test(
                "Logout",
                "POST",
                "auth/logout",
                200
            )

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting Car Marketplace API Tests (P1 Features)")
        print(f"Backend URL: {self.base_url}")
        
        try:
            self.test_auth_flows()
            self.test_vehicle_endpoints()
            self.test_dealer_endpoints()
            self.test_dealer_vehicle_crud()  # New P1 feature tests
            self.test_image_upload()         # New P1 feature tests
            self.test_enquiry_endpoints()
            self.test_enquiry_email_integration()  # New P1 feature tests
            self.test_stats_endpoint()
            self.test_protected_endpoints()
        except Exception as e:
            print(f"\n❌ Test suite failed with error: {str(e)}")
            return 1

        # Print final results
        print("\n" + "="*60)
        print("FINAL TEST RESULTS")
        print("="*60)
        print(f"📊 Tests passed: {self.tests_passed}/{self.tests_run}")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"📈 Success rate: {success_rate:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return 1

def main():
    tester = CarMarketplaceAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())