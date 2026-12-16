# TechOps Hub — Internal Technology Management Platform

- **Live Application**: https://techops-web.onrender.com/
- **GitHub Repository**: https://github.com/code-silver01/Assignment1

An internal technology management platform built with **React + TypeScript**, **FastAPI (Python)**, and **PostgreSQL** to manage employees, company-owned IT assets, asset assignments, and recurring software/cloud subscriptions in Indian Rupees (INR) with Indian Standard Time (IST) date calculations.

---

## Features Implemented

### 1. Employee Management
- Create and update employees with unique `employee_id` and `email` validation.
- Filter employees by `department`, `employment_status` (`Active` / `Inactive`), and search by name, ID, or email.
- Enforces business rule: **only `Active` employees can receive new IT asset assignments**.

### 2. IT Asset Management
- Centralized inventory for `Laptop`, `Desktop`, `Mobile Phone`, `Monitor`, `Networking Equipment`, `Accessories`, and `Other`.
- Newly registered assets default to `Available`.
- Validation: unique Asset ID (`asset_code`), `purchase_price > 0`, and `warranty_expiry_date >= purchase_date`.
- **Asset Assignment Lifecycle**:
  - Assigning an `Available` asset to an `Active` employee automatically sets status to `Assigned`.
  - Unassigning an asset automatically resets status to `Available`.
  - Assets marked `Under Maintenance` or `Retired` cannot be assigned.
  - Prevents simultaneous assignment to multiple employees.
- Filter by category, status, and assigned employee; sort by purchase price or purchase date; search by asset name, Asset ID, or serial number.
- Dedicated Asset Detail page with full edit capabilities, assignment controls, and assignment history audit trail.

### 3. Software Subscription Management
- Manage recurring SaaS, AI, security, developer tools, and cloud infrastructure subscriptions.
- Supports `Monthly`, `Quarterly`, `Half-Yearly`, and `Yearly` billing cycles, plus `Active`, `Expired`, and `Cancelled` statuses.
- Validation: `subscription_cost > 0`, `total_licenses > 0`, `used_licenses <= total_licenses`, and `next_renewal_date >= subscription_start_date`.
- **Calendar-Based Renewal**: Renewing an active subscription advances `next_renewal_date` by exact calendar months (`+1`, `+3`, `+6`, or `+12` months with end-of-month clamping) and records renewal history.

### 4. Expense Calculation & Business Logic (INR / IST)
- **Monthly Equivalent Cost**: Monthly = `cost`, Quarterly = `cost / 3`, Half-Yearly = `cost / 6`, Yearly = `cost / 12`.
- **Annual Equivalent Cost**: Monthly = `cost × 12`, Quarterly = `cost × 4`, Half-Yearly = `cost × 2`, Yearly = `cost`.
- Cancelled and Expired subscriptions are excluded from recurring expense calculations.
- **License Utilization**: `(used_licenses / total_licenses) × 100`, highlighting subscriptions below **50%** utilization.
- **Estimated Monthly Unused License Cost**: `Monthly Equivalent Cost × (Unused Licenses / Purchased Licenses)`.
- All 30-day renewal and warranty expiry windows are evaluated in **Indian Standard Time (`Asia/Kolkata`)**.

### 5. Technology Management Dashboard
- 12 live KPI summary cards backed by PostgreSQL queries.
- Interactive charts (Monthly Subscription Expenses by Category, IT Assets by Status, and Software License Utilization bars).
- Upcoming Subscription Renewals (next 30 days) with quick one-click Renew, and Warranty Expiries (next 30 days, non-retired assets).

### Bonus Features Included
- **Audit History Tables**: `asset_assignment_history` and `subscription_renewal_history`.
- **CSV Export**: Export IT assets and software subscriptions directly from list pages.
- **Swagger / OpenAPI Docs**: Available automatically at `/docs` and `/redoc`.
- **Automated API & Unit Tests**: `pytest` suite in `/tests`.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Lucide Icons
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn, Psycopg2
- **Database**: PostgreSQL 15+ (with `db/schema.sql`, `db/seed.sql`, and `db/init_db.py`)
- **Testing**: Pytest + FastAPI TestClient + HTTPX

---

## Project Structure

```text
Assignment1/
├── backend/
│   ├── app/
│   │   ├── routers/         # employees.py, assets.py, subscriptions.py, dashboard.py
│   │   ├── services/        # business_logic.py (INR math, IST dates, calendar renewals)
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── schemas.py
│   └── requirements.txt
├── db/
│   ├── schema.sql           # PostgreSQL DDL with constraints & indexes
│   ├── seed.sql             # Fictional sample data (7 employees, 12 assets, 10 subscriptions)
│   └── init_db.py           # Python helper to apply schema.sql & seed.sql to PostgreSQL
├── frontend/
│   ├── src/
│   │   ├── api/             # Typed REST client
│   │   ├── components/      # Layout, StatusBadge, Toast
│   │   ├── pages/           # Dashboard, Employees, Assets, Subscriptions
│   │   ├── types/
│   │   └── utils/           # INR formatting, dates, CSV export
│   └── package.json
├── screenshots/             # UI screenshots
├── tests/
│   └── test_api.py          # Unit & integration tests
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **PostgreSQL** 15 or higher
- **Python** 3.12+
- **Node.js** 20+ and **npm**

---

## Installation & Setup Instructions

### 1. Environment Variables
Create `.env` in the project root from `.env.example`:
```bash
cp .env.example .env
```
Update `DATABASE_URL` with your PostgreSQL username, password, host, port, and database name:
```env
DATABASE_URL=postgresql+psycopg2://postgres:your_password@localhost:5432/techops_db
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
VITE_API_BASE_URL=http://localhost:8000
```

### 2. PostgreSQL Database Creation & Sample Data
Create the `techops_db` database in PostgreSQL (via `psql` or pgAdmin):
```sql
CREATE DATABASE techops_db;
```
Then apply the schema and seed data using either `psql`:
```bash
psql -U postgres -d techops_db -f db/schema.sql
psql -U postgres -d techops_db -f db/seed.sql
```
Or using the included Python initializer (after installing backend dependencies):
```bash
python db/init_db.py
```

### 3. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- **API Base URL**: http://localhost:8000
- **Swagger Docs**: http://localhost:8000/docs

### 4. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 in your browser.

---

## Deploying to Render (PostgreSQL + Backend + Frontend)

This repository includes a [render.yaml](render.yaml) Blueprint and automatic Render `DATABASE_URL` normalization (`postgres://` → `postgresql+psycopg2://`).

1. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Blueprint**.
2. Connect your GitHub repository (`code-silver01/Assignment1`).
3. Render will automatically provision:
   - **PostgreSQL (`techops-db`)**
   - **FastAPI Web Service (`techops-api`)** — automatically runs `python db/init_db.py --if-empty` on first boot to apply `db/schema.sql` and `db/seed.sql`
   - **React Static Site (`techops-web`)** — configured with SPA routing (`/* → /index.html`)
4. When prompted for `VITE_API_BASE_URL` on `techops-web`, paste your `techops-api` Render URL (e.g. `https://techops-api.onrender.com`) and trigger a redeploy of `techops-web` if needed.

---

## Running Automated Tests

```bash
backend/.venv/Scripts/python -m pytest tests/test_api.py -v
```

---

## API Endpoint Documentation

| Module | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET` | `/health` | Service health check |
| Employees | `POST` | `/employees` | Create a new employee |
| Employees | `GET` | `/employees` | List employees (`?department=&status=&search=`) |
| Employees | `GET` | `/employees/{id}` | Get employee by ID |
| Employees | `PATCH` | `/employees/{id}` | Update employee details |
| IT Assets | `POST` | `/assets` | Register a new IT asset (`Available` by default) |
| IT Assets | `GET` | `/assets` | List assets (`?category=&status=&assigned_employee_id=&search=&sort_by=&sort_order=`) |
| IT Assets | `GET` | `/assets/{id}` | Get asset details & assignment history |
| IT Assets | `PATCH` | `/assets/{id}` | Update asset details, status, or notes |
| IT Assets | `POST` | `/assets/{id}/assign` | Assign an `Available` asset to an `Active` employee |
| IT Assets | `POST` | `/assets/{id}/unassign` | Unassign asset and reset status to `Available` |
| Subscriptions | `POST` | `/subscriptions` | Create a new software subscription |
| Subscriptions | `GET` | `/subscriptions` | List subscriptions (`?category=&status=&billing_cycle=&search=`) |
| Subscriptions | `GET` | `/subscriptions/{id}` | Get subscription details & renewal history |
| Subscriptions | `PATCH` | `/subscriptions/{id}` | Update subscription details, licenses, or status |
| Subscriptions | `POST` | `/subscriptions/{id}/renew` | Renew an active subscription using calendar months |
| Dashboard | `GET` | `/dashboard/summary` | Consolidated KPI metrics (INR / IST) |
| Dashboard | `GET` | `/dashboard/expenses` | Breakdowns by category, provider, status, and license utilization |
| Dashboard | `GET` | `/dashboard/upcoming-renewals` | Subscriptions renewing & warranties expiring within 30 days (IST) |

---

## Database Design Decisions

- **Core Tables**: `employees`, `assets`, and `subscriptions` follow the exact schema specification with `NUMERIC(12, 2)` for all monetary columns, `CHECK` constraints for valid enums and numeric bounds, `UNIQUE` constraints on `employee_id`, `email`, and `asset_code`, and indexes on frequently filtered columns.
- **Audit Tables**: Added `asset_assignment_history` and `subscription_renewal_history` with foreign keys to preserve a full operational audit trail for assignments and renewals.

---

## Screenshots

UI screenshots demonstrating the mandatory pages with the Warm Stone & Terracotta theme:

### Technology Management Dashboard
![Technology Management Dashboard](screenshots/01-dashboard.png)

### IT Asset List Page
![IT Asset List Page](screenshots/02-assets-list.png)

### IT Asset Detail Page
![IT Asset Detail Page](screenshots/03-asset-detail.png)

### Software Subscription List Page
![Software Subscription List Page](screenshots/04-subscriptions-list.png)

### Software Subscription Detail Page
![Software Subscription Detail Page](screenshots/05-subscription-detail.png)

---

## Known Limitations

- **Auto-Renewal Flag**: `auto_renewal` is an informational setting stored in the database; no external payment gateway or automated billing integration is included.
- **Authentication**: Single-organization internal tool without user login/RBAC (listed as optional bonus features).
- **Render Free Tier Cold Start**: On the hosted Render free tier, the backend web service spins down after 15 minutes of inactivity, so the first request after idle may take 30–50 seconds.
