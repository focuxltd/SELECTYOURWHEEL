# SelectYourWheel.com - Product Requirements Document

## Problem Statement
Build a responsive, modern vehicle marketplace similar to AutoTrader.co.uk for selectyourwheel.com.

## Architecture
- Frontend: React 19 + Tailwind + Shadcn UI + React Router
- Backend: FastAPI + MongoDB (Motor async)
- Auth: JWT httpOnly cookies + bcrypt
- Storage: Emergent Object Storage for vehicle images
- Email: SendGrid (placeholder key - user needs to add real key)
- Design: Swiss high-contrast light theme (Cabinet Grotesk + Satoshi)

## What's Been Implemented

### Phase 1 (MVP) - 2026-04-04
- Full backend API with 15+ endpoints
- 30 seed vehicles, 6 dealers, JWT auth with brute force protection
- Homepage, search with filters, vehicle detail, compare, dealers, contact
- Login/register with buyer/dealer roles
- Dashboard with saved vehicles and enquiries

### Phase 2 (P1) - 2026-04-04
- Dealer Dashboard with full CRUD (add/edit/delete vehicles, view enquiries)
- Vehicle image upload via Emergent Object Storage
- SendGrid email notifications on enquiry (placeholder key - logs warning)
- Role-based dashboard routing (dealers see dealer dashboard)

## Prioritized Backlog
### P2
- Finance calculator
- User reviews/ratings for dealers
- Social sharing
- Saved search alerts
- Advanced dealer analytics
