# OpsPulse — SLA & Incident Tracker

A full-stack MERN application built for engineering, SRE, and DevOps teams to log, prioritize, monitor, and resolve cloud service incidents with real-time SLA tracking, MTTR metrics, service health visibility, and audit timelines.

---

## Problem Statement & Solution

**Problem:** When cloud services or APIs experience outages, teams often track active incidents across scattered chat threads—leading to missed SLA deadlines, poor visibility into affected services, and lost post-mortem context.

**Solution:** **OpsPulse** centralizes incident management into a single, real-time dashboard. Teams can log incidents with severity levels, track their lifecycle (`Open` → `Investigating` → `Resolved`), monitor live SLA countdowns and breach alerts, visualize overall service health, document post-mortem fixes, and export reports.

---

## Key Features & Functionality

- **Incident CRUD & Lifecycle Management:** Create incidents with title, service name, severity (`Low`, `Medium`, `High`, `Critical`), and description; update status inline; delete obsolete entries with confirmation.
- **Live SLA Tracking & Breach Detection:** Automatically computes SLA deadlines by severity (`Critical: 15m`, `High: 60m`, `Medium: 240m`, `Low: 1440m`), refreshes countdowns every 30 seconds, and flags overdue incidents as **Breached**.
- **Global Metrics & Avg MTTR:** Dashboard stat cards always reflect database-wide counts (`Total`, `Active / Open`, `SLA Breached`, `Resolved`) alongside average **Mean Time To Resolve (MTTR)** computed from `createdAt` to `resolvedAt`.
- **Service Health Overview:** Dynamic status pills summarize each unique service as **Healthy**, **Degraded**, or **Outage / Critical**.
- **Post-Mortem Resolution Notes:** Prompts for an optional root-cause/fix note when marking an incident as `Resolved` and highlights it on the incident card.
- **Incident Audit Timeline:** Records every status transition and resolution note with timestamps inside MongoDB's `history` array, displayed in an expandable timeline per card.
- **Real-Time Search & Multi-Filter:** Filter incidents simultaneously by search keyword (title or service), status, and severity.
- **War-Room Update & CSV Export:** One-click copy of a formatted incident summary for Slack/Teams, plus one-click CSV export of the currently filtered incidents.
- **Validation & Error Handling:** Frontend and backend validation for required fields, valid MongoDB ObjectIds, allowed status values, and user-friendly error banners.

---

## Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js (Vite), Axios, CSS (inline styling) |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB Atlas (Mongoose ODM) |
| **Tooling** | VS Code, Nodemon, Git, GitHub |
| **AI Assistant** | Code0 VS Code Extension (`frigga.code0`) |

---

## Application Architecture

```text
ops-pulse/
├── backend/
│   ├── models/
│   │   └── Incident.js              # Mongoose schema, validations & audit history
│   ├── controllers/
│   │   └── incidentController.js    # CRUD logic, filtering, error handling & history updates
│   ├── routes/
│   │   └── incidentRoutes.js        # REST API endpoints (/api/incidents)
│   ├── server.js                    # Express app, CORS, JSON parser & MongoDB connection
│   ├── package.json
│   └── .env                         # PORT & MONGO_URI (excluded via .gitignore)
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   │   └── api.js               # Axios API client
│   │   ├── App.jsx                  # Dashboard, SLA logic, metrics, health overview & UI
│   │   └── main.jsx                 # React entry point
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── screenshots/
│   └── dashboard.png                # Application screenshot
├── .gitignore
└── README.md
```

### REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/incidents` | Fetch all incidents (supports optional `status` and `severity` query params) |
| `POST` | `/api/incidents` | Create a new incident and initialize the audit `history` array |
| `PATCH` | `/api/incidents/:id` | Update status, save `resolvedAt` / `resolutionNote`, and append to `history` |
| `DELETE` | `/api/incidents/:id` | Delete an incident by MongoDB ObjectId |

---

## Setup & Installation

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas account (or local MongoDB instance)
- Git

### 1. Clone the repository
```bash
git clone [https://github.com/](https://github.com/)<your-username>/ops-pulse.git
cd ops-pulse
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/opspulse?retryWrites=true&w=majority
```

### 3. Frontend Setup
Open a new terminal and run:
```bash
cd frontend
npm install
```

---

## Running the Application

### Start Backend Server
In the `backend/` directory:
```bash
npm run dev
```
The backend API runs at `http://localhost:5000` and logs `MongoDB connected successfully`.

### Start Frontend App
In a separate terminal inside `frontend/`:
```bash
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## Screenshots

![OpsPulse Dashboard](./screenshots/dashboard.png)

*(Optional: Add additional screenshots showing resolved incidents, post-mortem notes, and the expanded audit timeline.)*

---

## Testing & Verification

Core application workflows verified manually:
1. **Create Incident:** Logged `Critical` and `High` incidents and verified persistence in MongoDB Atlas.
2. **Validation & Error Handling:** Confirmed empty title/service submissions display clear error banners and malformed ObjectIds return `400`/`404` JSON responses.
3. **SLA Countdown & Breach Detection:** Confirmed `Critical` (15m SLA) incidents automatically transition to `Breached` and increment the **SLA Breached** card.
4. **Resolution, Post-Mortem & Audit Timeline:** Transitioned incidents to `Resolved` with a root-cause note; verified `Avg MTTR` updates and chronological entries append to `View Audit Timeline`.
5. **Search, Filters & CSV Export:** Verified combined search/status/severity filtering and downloaded valid CSV reports.

---

## AI Development Experience (Code0 VS Code Extension)

During development, I used the **Code0 VS Code Extension** (`frigga.code0`) to assist with architecture, coding, and debugging across the following tasks:

1. **Backend Architecture & Mongoose Schema Design**
   - *How it helped:* Assisted in organizing the backend into `models/`, `controllers/`, and `routes/`, and drafting the `Incident` schema with validation rules and an embedded `history` array.
   - *Independent verification:* Reviewed every field, enum constraint, and timestamp option, then verified document creation in MongoDB Atlas.
   - *Outcome:* A clean, modular, and maintainable REST API structure.

2. **REST API Validation & Error Handling**
   - *How it helped:* Assisted in implementing `mongoose.Types.ObjectId.isValid()` checks, allowed-status validation, and proper HTTP status codes (`200`, `201`, `400`, `404`, `500`).
   - *Independent verification:* Tested valid payloads, missing fields, and malformed IDs to confirm predictable JSON responses.
   - *Outcome:* Reliable API endpoints with graceful error handling.

3. **Frontend Dashboard & SLA Monitoring Logic**
   - *How it helped:* Assisted in structuring React state in `App.jsx` for global metrics, MTTR calculation, SLA countdown helpers, Service Health Overview pills, and CSV export.
   - *Independent verification:* Verified elapsed-time math, confirmed global metrics stay accurate regardless of active filters, and tested the 30-second live refresh timer.
   - *Outcome:* A responsive incident tracker with real-time SLA visibility.

4. **Debugging Runtime & Environment Issues**
   - *How it helped:* Helped identify the `TypeError: argument handler must be a function` crash caused by missing controller exports during refactoring, along with MongoDB Atlas auth and Vite/Axios setup issues.
   - *Independent verification:* Restored all exported handlers in `incidentController.js`, updated `.env`, installed `axios` in `frontend/`, and verified clean startup logs on both servers.
   - *Outcome:* Zero startup errors and smooth frontend-to-backend communication.

5. **Audit Timeline & Post-Mortem Workflow**
   - *How it helped:* Assisted in integrating MongoDB's `$push` operator inside `updateIncidentStatus` to log every status change with timestamps and resolution notes.
   - *Independent verification:* Updated an incident's status multiple times and expanded **View Audit Timeline** to confirm chronological ordering and accurate timestamps.
   - *Outcome:* Full lifecycle traceability for every incident.

---

## Known Limitations & Future Improvements

- **No Authentication / RBAC:** Currently open without user login or role-based access control.
- **Client-Side Search & SLA Evaluation:** Filtering and SLA breach checks run in the browser after fetching all records; server-side indexing/aggregation would be needed at large scale.
- **No Pagination:** All incidents are fetched in a single API call.
- **No Automated Tests Yet:** Tested manually; adding Jest/Supertest API tests and React Testing Library unit tests is a planned next step.
- **Hardcoded API Base URL:** `frontend/src/services/api.js` currently targets `http://localhost:5000`; for production deployment, move this to `VITE_API_URL`.
