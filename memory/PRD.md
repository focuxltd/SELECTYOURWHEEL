# SelectYourWheel.com - Product Requirements Document

## Problem Statement
Build a responsive, modern vehicle marketplace website similar to AutoTrader.co.uk for the domain selectyourwheel.com. Features: vehicle search by make/model/price/location, homepage with featured cars, detailed vehicle listing page, user-friendly search interface, user accounts, dealer logins, and contact forms.

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI + React Router
- **Backend**: FastAPI (Python) + MongoDB (Motor async driver)
- **Auth**: JWT-based with httpOnly cookies, bcrypt password hashing
- **Design**: Swiss high-contrast light theme (Cabinet Grotesk + Satoshi fonts)

## User Personas
1. **Car Buyer** - Searches for vehicles, saves favorites, sends enquiries
2. **Car Dealer** - Lists vehicles, receives enquiries, manages dealership profile
3. **Admin** - Manages all users, vehicles, and enquiries

## Core Requirements
- Vehicle search with advanced filters (make, model, year, price, mileage, fuel type, transmission, location, body type)
- Featured vehicles on homepage
- Vehicle detail page with image gallery, specs, and enquiry form
- Vehicle comparison tool (up to 4 vehicles)
- JWT authentication for users and dealers
- Dealer listings page
- Contact form (enquiries stored in MongoDB)
- Mobile responsive design

## What's Been Implemented (2026-04-04)
- Full backend API with 15+ endpoints
- 30 seed vehicles across 22 makes and 6 dealers
- JWT auth with brute force protection
- Homepage with hero, search, featured vehicles, stats, popular makes
- Search page with sidebar filters, sort, pagination
- Vehicle detail page with gallery, tabs, enquiry form
- Compare page (side-by-side up to 4 vehicles)
- Login/Register pages (buyer and dealer roles)
- Dashboard with saved vehicles and enquiries
- Dealers listing page
- Contact page with form
- Full responsive layout with glassmorphism header

## Prioritized Backlog
### P0 (Done)
- Vehicle search & browse
- Homepage with featured cars
- Auth (login/register)
- Vehicle detail & enquiry

### P1
- Dealer dashboard (manage own listings)
- Vehicle image upload
- Email notifications for enquiries
- Saved search alerts

### P2
- Vehicle valuation tool
- Finance calculator
- User reviews/ratings for dealers
- Social sharing
