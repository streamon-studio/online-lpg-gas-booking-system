# Online LPG Gas Booking System (Metro LPG Agency)

A clean, classic full-stack web application for managing domestic and commercial LPG cylinder refill bookings, new gas connection requests, delivery tracking, and agency administration.

The frontend is built with plain HTML, CSS, and vanilla JavaScript so it deploys directly on **GitHub Pages** without any build tools. A structured **Node.js + Express REST backend** is included inside `backend/` with signed token authentication, persistent JSON storage, and a relational SQL reference schema (`backend/db/schema.sql`).

---

## Default Login Credentials

| Role | Page | Username / Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin.html` | `admin` (or `admin@metrolpg.in`) | `admin123` |
| **Customer 1** | `customer.html` | `ravi@example.com` (or `CN-100101`) | `user123` |
| **Customer 2** | `customer.html` | `anita@example.com` (or `CN-100102`) | `user123` |

---

## Main Features

- **Home (`index.html`)**: Live cylinder tariff and godown stock table, quick booking/application tracker, and LPG safety reminders.
- **Book Refill (`book.html`)**: Cylinder selection (`14.2 kg Domestic`, `5 kg Mini`, `19 kg Commercial`), quantity & live total calculation, auto-fill for logged-in consumers, and printable booking cash memo.
- **New Connection (`connection.html`)**: Online KYC connection request form generating a trackable application ID (`CONN-2026-...`).
- **Track Status (`track.html`)**: Search by Booking ID, Application ID, Consumer Number, or Mobile Number with a 4-stage delivery timeline and print receipt option.
- **Customer Portal (`customer.html`)**: Consumer sign-in, new consumer registration (auto-assigns `CN-...` Consumer No), booking history, and order cancellation (restores stock).
- **Admin Panel (`admin.html`)**:
  - Dashboard overview metrics and recent orders
  - Update booking statuses (`Pending` -> `Confirmed` -> `Out for Delivery` -> `Delivered` / `Cancelled`) and assign delivery staff
  - Edit cylinder unit rates, godown stock, and delivery windows
  - Approve or reject new connection requests (auto-issues Consumer Numbers)
  - Manage registered consumers and delivery staff roster
  - Configure or test the live Backend API URL directly from the UI

---

## Hosting Frontend on GitHub Pages

Because all frontend pages and assets live in the repository root with relative links (`css/style.css`, `js/...`), no build step is needed:

1. Create a new repository on GitHub (for example, `online-lpg-booking-system`).
2. Upload or push all files in this folder to the `main` branch.
3. Open your GitHub repository **Settings -> Pages**.
4. Under **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` and folder `/ (root)`
5. Click **Save**. Within a minute, your site will be live at `https://<your-username>.github.io/<repo-name>/`.

> **Note:** Even before deploying the Node.js backend, the GitHub Pages site works out of the box using Browser Storage Mode (`localStorage`) so you can test booking, tracking, customer login, and admin management immediately.

---

## Running & Hosting the Backend (`backend/`)

### Option A: Run Locally (Full-Stack Mode)

Requires Node.js 18+:

```bash
cd backend
npm install
npm start
```

Open `http://localhost:5000` in your browser. The Express server serves both the REST API (`/api/*`) and the frontend pages, and saves persistent records in `backend/db/data.json`.

### Option B: Host Backend Online (e.g. Render) + Connect to GitHub Pages

1. Deploy the `backend/` folder to a free Node web host such as **Render** (a ready-to-use `backend/render.yaml` blueprint is included).
2. Copy your deployed backend URL (for example, `https://metro-lpg-backend.onrender.com`).
3. Connect the GitHub Pages frontend to your backend using either method:
   - **No code edit:** Open `admin.html` on GitHub Pages -> log in (`admin` / `admin123`) -> **Backend Settings** -> paste your backend URL -> click **Save & Test Connection**.
   - **Permanent default:** Set `API_BASE_URL: "https://your-backend-url.onrender.com"` in `js/config.js` and push to GitHub.

---

## Backend API Summary

- `GET /api/health` - Service health check
- `GET /api/cylinders` - List cylinder rates and available stock
- `POST /api/bookings` - Create refill booking and deduct stock
- `POST /api/connections` - Submit new connection KYC request
- `GET /api/track?q=...` - Track booking, connection application, or consumer orders
- `POST /api/auth/customer/login` & `POST /api/auth/customer/register` - Consumer auth
- `GET /api/customer/bookings` & `POST /api/customer/bookings/:id/cancel` - Consumer orders
- `POST /api/auth/admin/login` - Admin login (returns signed HMAC Bearer token)
- `GET /api/admin/dashboard` - Full admin dataset (protected)
- `PATCH /api/admin/bookings/:id`, `DELETE /api/admin/bookings/:id` - Manage orders (protected)
- `PATCH /api/admin/cylinders/:id` - Update stock and prices (protected)
- `PATCH /api/admin/connections/:id` - Approve/reject new connection requests (protected)
- `POST /api/admin/customers`, `POST /api/admin/staff`, `PATCH /api/admin/staff/:id/toggle` - People management (protected)

---

## Folder Layout

```text
Online-LPG-Gas-Booking-System/
├── index.html
├── book.html
├── connection.html
├── track.html
├── customer.html
├── admin.html
├── .nojekyll
├── css/
│   └── style.css
├── js/
│   ├── config.js
│   ├── storage.js
│   ├── api.js
│   ├── common.js
│   ├── home.js
│   ├── book.js
│   ├── connection.js
│   ├── track.js
│   ├── customer.js
│   └── admin.js
└── backend/
    ├── package.json
    ├── .env.example
    ├── render.yaml
    ├── server.js
    ├── middleware/auth.js
    ├── db/
    │   ├── schema.sql
    │   ├── seed.js
    │   └── store.js
    └── routes/
        ├── auth.js
        ├── public.js
        └── admin.js
```
