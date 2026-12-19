# OpsPulse — SLA & Incident Tracker

A full-stack MERN application built for engineering, SRE, and DevOps teams to log, prioritize, monitor, and resolve cloud service incidents with real-time SLA tracking, MTTR metrics, service health visibility, and audit timelines.

## Problem & Solution
When cloud services or APIs experience outages, teams often lose track of active incidents across chat threads—missing SLA deadlines and losing post-mortem context. **OpsPulse** centralizes incident management in one clean dashboard where teams can track incident lifecycles (Open -> Investigating -> Resolved), monitor live SLA countdowns, inspect service health at a glance, and document resolution notes.

---

## Features & Functionality
- **Incident CRUD & Lifecycle Management:** Create incidents with title, service name, severity (Low, Medium, High, Critical), and description; update status inline; delete obsolete entries with confirmation.
- **Live SLA Tracking & Breach Detection:** Automatically calculates SLA deadlines based on severity (Critical: 15m, High: 60m, Medium: 240m, Low: 1440m), refreshes countdowns every 30 seconds, and flags overdue incidents as **Breached**.
- **Global Metrics & Avg MTTR:** Real-time dashboard cards display Total, Active (Open), SLA Breached, Resolved counts, and average **Mean Time To Resolve (MTTR)** calculated from createdAt to resolvedAt.
- **Service Health Overview:** Visual status pills summarizing each service as **Healthy**, **Degraded**, or **Outage / Critical**.
- **Post-Mortem Resolution Notes:** Prompts for an optional root-cause/fix note when resolving an incident and displays it directly on the card.
- **Incident Audit Timeline:** Records every status transition and resolution note with timestamps in MongoDB (history array), viewable inside an expandable timeline on each card.
- **Search & Multi-Filter:** Filter incidents in real time by search query (title or service), status, and severity.
- **One-Click War-Room Update & CSV Export:** Copy a formatted incident summary for Slack/Teams, or export filtered incidents to a CSV report.
- **Validation & Error Handling:** Frontend and backend validation for required fields, valid MongoDB ObjectIds, allowed status values, and clear error banners.

---

## Technologies Used
- **Frontend:** React.js (Vite), Axios, CSS (inline styling)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas (Mongoose ODM)
- **Dev Tools:** VS Code, Nodemon, Git, GitHub, **Code0 VS Code Extension (frigga.code0)**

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
│   └── .env                         # PORT and MONGO_URI (excluded via .gitignore)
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


### API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | /api/incidents | Fetch all incidents (supports optional status & severity query params) |
| POST | /api/incidents | Create a new incident and initialize audit history |
| PATCH | /api/incidents/:id | Update status, save resolvedAt / resolutionNote, and append to audit history |
| DELETE | /api/incidents/:id | Delete an incident by MongoDB ObjectId |

---

## Setup & Installation

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas account (or local MongoDB instance)
- Git

### 1. Clone the repository
git clone https://github.com/<your-username>/ops-pulse.git
cd ops-pulse

### 2. Backend Setup
cd backend
npm install

Create a `.env` file inside `backend/`:
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/opspulse?retryWrites=true&w=majority

### 3. Frontend Setup
Open a new terminal and run:
cd frontend
npm install

---

## Running the Application

### Start Backend Server
In the `backend/` directory:
npm run dev

The API will run at http://localhost:5000 (and log `MongoDB connected successfully`).

### Start Frontend App
In a separate terminal inside `frontend/`:
npm run dev

Open http://localhost:5173 in your browser.

---

## Screenshots / Demo
![OpsPulse Dashboard](./screenshots/dashboard.png)

*(Optional: Add a second screenshot showing a resolved incident with a post-mortem note and expanded audit timeline.)*

---

## Testing & Verification
Major workflows tested manually:
1. **Create Incident:** Logged Critical and High incidents and verified persistence in MongoDB Atlas.
2. **Validation & Error Handling:** Verified empty title/service submissions trigger error messages and malformed IDs return 400/404 responses.
3. **SLA Countdown & Breach Flagging:** Verified Critical (15m SLA) incidents automatically switch to Breached and increment the SLA Breached card.
4. **Status Update, Post-Mortem & Audit Timeline:** Transitioned incidents to Resolved with a root-cause note, confirming Avg MTTR updates and history entries append cleanly.
5. **Search, Filter & CSV Export:** Confirmed combined search/status/severity filtering and downloaded CSV output.

---

## AI Development Experience (Code0 VS Code Extension)
During development, I used the **Code0 VS Code Extension** (frigga.code0) as an AI coding assistant across the following specific tasks:

1. **Backend Architecture & Mongoose Schema Design**
   - *How it helped:* Assisted in structuring the Express backend into models/, controllers/, and routes/, and drafting the Incident schema including validation rules and the embedded history array.
   - *Independent verification:* Reviewed each schema field, enum constraint, and timestamp option, then tested creating documents directly against MongoDB Atlas.
   - *Outcome:* A clean, modular, and maintainable backend API structure.

2. **REST API Validation & Error Handling**
   - *How it helped:* Helped implement mongoose.Types.ObjectId.isValid() checks, allowed-status validation, and consistent HTTP status codes (200, 201, 400, 404, 500).
   - *Independent verification:* Tested both valid payloads and invalid/missing fields and checked API responses in the browser and terminal logs.
   - *Outcome:* Reliable API endpoints that fail gracefully with descriptive JSON error messages.

3. **Frontend Dashboard & SLA Monitoring Logic**
   - *How it helped:* Assisted in building React state management in App.jsx for the global metrics, MTTR calculation, SLA countdown helpers, service health overview pills, and CSV export function.
   - *Independent verification:* Verified elapsed time math, confirmed global stats remain accurate even when filters are applied, and tested the live 30-second timer refresh.
   - *Outcome:* A responsive, single-view incident dashboard with real-time SLA visibility.

4. **Debugging Runtime & Configuration Errors**
   - *How it helped:* Helped diagnose the TypeError: argument handler must be a function error caused by missing controller exports during refactoring, as well as the MongoDB Atlas authentication issue and Vite React setup.
   - *Independent verification:* Restored all exported controller handlers, updated .env credentials, reinstalled axios in frontend/, and verified clean startup logs for both servers.
   - *Outcome:* Zero startup errors and smooth frontend-to-backend integration.

5. **Audit Timeline & Post-Mortem Workflow**
   - *How it helped:* Assisted in wiring MongoDB's $push operator in updateIncidentStatus to record every status change with timestamps and resolution notes.
   - *Independent verification:* Updated an incident's status multiple times and expanded the card's View Audit Timeline to confirm chronological ordering and accurate timestamps.
   - *Outcome:* Full lifecycle traceability for every incident.

---

## Known Limitations
- **No Authentication / RBAC:** Anyone with access to the app can create, update, or delete incidents.
- **Client-Side SLA Evaluation & Search:** SLA breach indicators and text search currently run in the browser after fetching incidents, which is ideal for small datasets but would need server-side indexing/aggregation at large scale.
- **No Pagination:** All incidents are loaded in a single request.
- **No Automated Tests Yet:** Testing was performed manually; adding Jest/Supertest API tests and React Testing Library tests is a planned improvement.
- **Hardcoded API Base URL:** frontend/src/services/api.js points to http://localhost:5000; for production deployment, this should be moved to a Vite environment variable (VITE_API_URL).
