# Gatekeeper Network CRM

Full-stack real-estate & home-loan partner CRM built with **React + Vite + Tailwind CSS**, **NestJS + Prisma**, **PostgreSQL**, **Redis**, **Elasticsearch**, and **SeaweedFS S3**.

## Key Features
- **Core CRM**: Dashboard, Leads Management, Partners & Watchmen (100-Point Verification & Tier Rewards), Commissions & UPI Payouts, Reports & Export (`CSV`, `Excel`, `PDF`), Users & Hierarchy, Workspace Settings.
- **Role-Specific Dashboards**: Operations Manager, Marketing Manager, Marketing Executive, Telecaller, Property Executive, Loan Executive, and Accounts & Finance.
- **WhatsApp Automation**: 3-Panel Visual Bot Flow Builder, Meta WhatsApp Cloud API webhook (`GET`/`POST /api/v1/bot/webhook`) with Redis multi-step chat state, live simulator, and Watchman QR / `wa.me` link generator.
- **Multi-Language UI**: 11 supported languages (`en`, `hi`, `mr`, `gu`, `ta`, `te`, `kn`, `bn`, `pa`, `ur`, `ml`).

## Project Structure
- `frontend/` — React 18 + Vite + Tailwind CSS + Recharts
- `backend/` — NestJS + Prisma ORM (`PostgreSQL`) + Redis + Elasticsearch + AWS SDK S3
- `docker-compose.yml` — PostgreSQL, Redis, Elasticsearch, and SeaweedFS S3 services

## Local Setup

1. **Start Infrastructure (Docker)**
   ```bash
   docker compose up -d
   ```

2. **Configure & Start Backend (`http://localhost:4000/api/v1`)**
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npx prisma generate
   npx prisma db push
   npm run seed
   npm run start:dev
   ```

3. **Configure & Start Frontend (`http://localhost:5173`)**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
