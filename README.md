# SubTrack — Subscription Intelligence Platform

SubTrack is a full-stack subscription management and recurring expense intelligence platform built with a minimal, monochromatic design philosophy inspired by Linear, Notion, Vercel, Raycast, and Stripe Dashboard.

It consolidates recurring subscriptions, normalizes billing cycles into accurate monthly and annual equivalents, detects overlapping services and potential duplicates, tracks renewal schedules, and surfaces potential savings opportunities from rarely used plans.

---

## Features

- **Minimal Monochromatic Interface**: Strictly neutral palette (`#FFFFFF`, `#F8F8F8`, `#FAFAFA`, `#171717`, `#EAEAEA`), Lucide icons, Inter typography, tabular numerical alignment, and optional Light / System / Dark theme support.
- **Dashboard Overview**:
  - Normalized monthly spending with month-over-month percentage change.
  - Estimated 12-month annual projection and active/paused/cancelled counts.
  - 6-month historical spending chart (Monthly vs. Yearly projection view).
  - Monochrome category donut breakdown.
  - Next 5 upcoming renewals and recent subscription activity log.
- **Subscription Management (Full CRUD)**:
  - Search, category filter, status filter, multi-criteria sorting (renewal date, normalized price, alphabetical), and Table / Card view switcher.
  - Create, edit, inspect details, pause, resume, renew, cancel, and delete subscriptions with confirmation dialogs for destructive actions.
  - Manual usage frequency tracking (`Daily`, `Weekly`, `Monthly`, `Rarely`, `Never`).
- **Analytics & Intelligence**:
  - Total monthly/yearly expenditure, average cost, highest-cost, and lowest-cost subscriptions.
  - Selectable historical trends (Last 3, 6, or 12 months).
  - Rule-based spending insights, duplicate detection warnings, and category overlap awareness.
  - Potential savings estimate from rarely/never used plans (explicitly framed as estimates for user review).
- **Renewal Calendar**:
  - Interactive monthly calendar grid showing scheduled renewals and amounts.
  - Month navigation, overdue indicators, click-to-inspect details, and a side-by-side monthly renewal list on desktop.
- **Renewal Notifications**:
  - In-app notification panel highlighting overdue renewals, renewals due today/tomorrow, and renewals within the next 7 days, with read-state persistence.
- **Settings & Data Management**:
  - Profile, workspace name, and password management.
  - Default currency selection (defaults to `INR ₹`), date format, and theme preference.
  - Multi-currency transparency: displays separate native currency breakdowns alongside converted totals using documented static reference FX rates.
  - Export subscriptions and spending reports as CSV, plus permanent account deletion.
- **Authentication**:
  - JWT authentication, bcrypt password hashing, protected routes, user-isolated data, and a development-only local password reset flow.

---

## Technology Stack

### Frontend
- React 19 + TypeScript + Vite
- Tailwind CSS + Radix UI primitives (shadcn/ui architecture)
- Lucide React icons
- Recharts for monochromatic data visualizations
- React Router, React Hook Form, Zod, Axios, date-fns

### Backend
- Node.js + Express.js + TypeScript
- Zod request validation + centralized error handling
- JWT (`jsonwebtoken`) + `bcryptjs`
- `decimal.js` for decimal-safe financial math

### Database
- PostgreSQL
- Prisma ORM + Prisma Migrations

---

## Architecture

```text
subtrack/
├── client/                  # React + Vite + Tailwind frontend (port 5173)
│   ├── src/
│   │   ├── components/      # Reusable UI primitives, modals, charts, notification panel
│   │   ├── contexts/        # AuthContext & ToastContext
│   │   ├── layouts/         # AppLayout with responsive 240px sidebar
│   │   ├── pages/           # Dashboard, Subscriptions, Analytics, Calendar, Settings, Auth
│   │   ├── services/        # Typed Axios API layer
│   │   ├── types/           # Shared TypeScript interfaces
│   │   └── utils/           # Currency/date formatting & helpers
│   └── package.json
├── server/                  # Express + Prisma REST API (port 5000)
│   ├── prisma/
│   │   ├── schema.prisma    # PostgreSQL schema & indexes
│   │   ├── migrations/      # Prisma migrations
│   │   └── seed.ts          # Demo account & 12 realistic sample subscriptions
│   ├── src/
│   │   ├── config/          # Env & Prisma client
│   │   ├── controllers/     # Auth, Subscriptions, Dashboard, Analytics, Calendar, Notifications, Settings
│   │   ├── middleware/      # JWT auth & error handling
│   │   ├── routes/          # REST API route definitions
│   │   ├── services/        # Analytics engine & notification sync
│   │   └── utils/           # Decimal-safe billing math, UTC date helpers, Zod schemas
│   └── package.json
├── scripts/
│   └── local-pg.mjs         # Optional local PostgreSQL helper for zero-setup dev
└── package.json             # Root scripts for concurrent dev, build, typecheck, and DB tasks
```

---

## Database Schema

- **`User`**: `id`, `name`, `email` (unique), `passwordHash`, `workspaceName`, `defaultCurrency` (default `INR`), `dateFormat`, `themePreference`, `resetToken`, `resetTokenExpiresAt`, `createdAt`, `updatedAt`.
- **`Subscription`**: `id`, `userId` (FK), `name`, `provider`, `category`, `amount` (`Decimal(12,2)`), `currency`, `billingCycle`, `startDate`, `nextBillingDate`, `paymentMethod`, `website`, `notes`, `status`, `usageFrequency`, `isSample`, `createdAt`, `updatedAt`. Indexed on `(userId)`, `(userId, status)`, `(userId, nextBillingDate)`, `(userId, category)`.
- **`Notification`**: `id`, `userId` (FK), `subscriptionId` (FK nullable), `title`, `message`, `type`, `isRead`, `dedupeKey`, `createdAt`.
- **`Activity`**: `id`, `userId` (FK), `subscriptionId` (FK nullable), `action`, `description`, `createdAt`.

---

## Financial Calculations & Multi-Currency Policy

Active recurring totals include only `ACTIVE` subscriptions (`PAUSED` and `CANCELLED` are excluded):

- **Monthly Equivalent**:
  - Weekly: `amount × 52 / 12`
  - Monthly: `amount`
  - Quarterly: `amount / 3`
  - Half-yearly: `amount / 6`
  - Yearly: `amount / 12`
- **Annual Equivalent**:
  - Weekly: `amount × 52`
  - Monthly: `amount × 12`
  - Quarterly: `amount × 4`
  - Half-yearly: `amount × 2`
  - Yearly: `amount`
- **Currency Normalization**: Subscriptions in multiple currencies are never added raw. Totals are converted to the user's preferred currency using SubTrack's documented static reference FX table (`1 USD = 85.00 INR, 0.92 EUR, 0.79 GBP, 1.54 AUD, 1.41 CAD, 1.34 SGD`), and native per-currency breakdowns are shown alongside converted totals.

---

## Local Setup & Execution

### 1. Prerequisites
- Node.js `v20+` and `npm`
- PostgreSQL (either a local PostgreSQL installation on port `5432`, or the bundled `npm run db:local` helper)

### 2. Install Dependencies
```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 3. Environment Configuration
Create `server/.env` and `client/.env` from the provided examples:

```bash
# server/.env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/subtrack?schema=public"
JWT_SECRET="replace-with-a-strong-random-secret-key"
JWT_EXPIRES_IN="7d"
CLIENT_URL="http://localhost:5173"
```

```bash
# client/.env
VITE_API_URL=http://localhost:5000/api
```

### 4. Start PostgreSQL, Run Migrations & Seed Demo Data
If you do not have PostgreSQL installed globally, start the bundled local instance in a separate terminal:
```bash
npm run db:local
```

Then run Prisma migrations and seed the demonstration workspace:
```bash
npm run db:migrate
npm run db:seed
```

### 5. Run Frontend & Backend Simultaneously
```bash
npm run dev
```
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api/health

### Demo Account
You can explore immediately using the **Explore Demo Workspace** button on `/login` or with:
- **Email**: `demo@subtrack.app`
- **Password**: `Demo@1234`

Newly registered accounts start with a clean empty workspace with no sample data mixed in.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Express API (`:5000`) and Vite React app (`:5173`) concurrently |
| `npm run build` | Build both server and client for production |
| `npm run typecheck` | Run TypeScript checks for both server and client |
| `npm run db:local` | Start local user-space PostgreSQL server on port `5432` |
| `npm run db:migrate` | Apply Prisma schema migrations |
| `npm run db:seed` | Seed demo user (`demo@subtrack.app`) and 12 sample subscriptions |

---

## Screenshots

- **Dashboard Overview**: Minimal KPI cards, 6-month spending bar chart (Monthly/Yearly toggle), monochrome category donut, upcoming renewals, and activity stream.
- **My Subscriptions**: Search, category/status filters, sorting, table/card views, inline usage tracking, and detail modal.
- **Analytics & Insights**: 3/6/12-month trend line chart, overlap & duplicate warnings, and potential savings estimates.
- **Renewal Calendar**: Monthly renewal schedule grid with click-to-inspect subscription details.
- **Settings**: Profile, security, currency/date/theme preferences, and CSV exports.
#   S U B T R A C K - S U B S C R I P T I O N - I N T E L L I G E N C E - P L A T F O R M  
 