# SprintPulse — Issue & Sprint Operations Tracker (MERN)

**SprintPulse** is a full-stack MERN application built to solve a common engineering and product workflow problem: small teams often lose track of sprint progress, blocked tasks, priority distribution, and *why* an issue changed state when relying on scattered notes or ad-hoc chat threads.

SprintPulse gives teams a clean workspace to organize sprints, manage issues across a structured workflow (`Todo` → `In Progress` → `Blocked` → `Done`), enforce blocker accountability rules, track an automatic audit trail of changes and comments, and monitor live sprint completion metrics.

---

## Core Features

- **Sprint Management:** Create, edit, switch, and delete sprints (`Planned`, `Active`, `Completed`) with sprint goals and date-range validation. Deleting a sprint safely moves its issues to **Backlog** with a system audit log entry instead of leaving orphaned records.
- **Kanban Board & List Views:** Switch seamlessly between a 4-column Kanban board (`Todo`, `In Progress`, `Blocked`, `Done`) and a compact tabular list view, both supporting instant status transitions.
- **Blocker Accountability Rules:** Moving or creating an issue as `Blocked` requires a meaningful `blockerReason` (enforced on both client and server). Resolving an issue out of `Blocked` automatically clears the blocker note and logs resolution in the activity timeline.
- **Live Metrics Dashboard:** Real-time KPI summary for the active scope (Total Issues, Completion %, Active Blockers, and Story Points Completed vs. Total).
- **Search & Multi-Criteria Filtering:** Filter by Sprint/Backlog, Status, Priority (`Low`, `Medium`, `High`, `Critical`), Tag, and search query (`q` matching title, description, assignee, or tags with safe regex escaping).
- **Slide-Over Detail Drawer & Audit Trail:** Inspect issue details, transition workflow status, post comments, and view a chronological audit trail (`created`, `status_change`, `updated`, `comment`).
- **Validation & Centralized Error Handling:** Zod request schema validation, Mongoose schema constraints, `ObjectId` route parameter validation, and structured JSON error responses (`400`, `404`, `409`, `500`).

---

## Technologies Used & Application Architecture

### Tech Stack

| Layer | Technology |
| --- | --- |
| **Database** | MongoDB + Mongoose ODM |
| **Backend** | Node.js (ESM), Express.js, Zod, Helmet, CORS, Morgan |
| **Frontend** | React 18, Vite, Lucide Icons, Custom CSS Design System |
| **Testing & Lint** | Node built-in test runner (`node:test`), Supertest, ESLint |

### Architecture & Folder Structure

```text
.
├── package.json                  # Root monorepo scripts (dev, install:all, build, test, seed)
├── docs/
│   ├── CODE0_GUIDE.md            # Scoped tasks for Code0 VS Code extension workflow
│   └── screenshots/              # Verified UI screenshots
├── server/
│   ├── .env.example              # Backend environment template
│   ├── src/
│   │   ├── app.js                # Express app factory (security, CORS, routes, error handlers)
│   │   ├── index.js              # HTTP server bootstrap & DB connection
│   │   ├── seed.js               # Idempotent demo data seeder
│   │   ├── config/db.js          # Mongoose connection lifecycle
│   │   ├── models/               # Sprint & Issue (+ embedded ActivityLog) schemas
│   │   ├── validators/           # Zod schemas & domain business rules
│   │   ├── controllers/          # Sprint & Issue controllers + metrics aggregation
│   │   ├── routes/               # REST API routers (/api/sprints, /api/issues)
│   │   ├── middleware/           # ObjectId guard, 404 & centralized error handler
│   │   └── utils/                # ApiError class & asyncHandler wrapper
│   └── tests/
│       └── api.test.js           # Supertest + MongoDB integration tests
└── client/
    ├── vite.config.js            # Vite config with /api proxy to Express (:5000)
    └── src/
        ├── api/client.js         # Normalized fetch wrapper (ApiClientError)
        ├── constants.js          # Shared statuses, priorities, date formatters
        ├── App.jsx               # Workspace state orchestration & toast notifications
        └── components/           # Header, MetricsStrip, FilterBar, IssueBoard, IssueList, Modals, Drawer
```

### REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check & MongoDB connection state |
| `GET` | `/api/sprints` | List sprints with aggregated issue/point metrics |
| `POST` | `/api/sprints` | Create a sprint (validates date range & unique name) |
| `PATCH` | `/api/sprints/:id` | Update sprint details or status |
| `DELETE` | `/api/sprints/:id` | Delete sprint and reassign its issues to Backlog |
| `GET` | `/api/issues` | List/filter issues (`sprintId`, `status`, `priority`, `tag`, `q`) |
| `GET` | `/api/issues/metrics` | Compute counts, completion %, and story points for scope |
| `POST` | `/api/issues` | Create an issue with initial audit log entry |
| `GET` | `/api/issues/:id` | Fetch single issue with full activity history |
| `PATCH` | `/api/issues/:id` | Update fields / transition status & append audit log entries |
| `POST` | `/api/issues/:id/comments` | Post a team comment to the issue audit trail |
| `DELETE` | `/api/issues/:id` | Permanently delete an issue |

---

## Installation & Execution Instructions

### Prerequisites

- **Node.js** v20+ (tested on Node.js `v26.15.1` LTS and npm `11.21.3`)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`, tested on MongoDB `9.0.9`) or a MongoDB Atlas connection URI

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the server environment example (already pre-configured for local MongoDB):

```bash
cp server/.env.example server/.env
```

Default `server/.env` values:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/sprintpulse
TEST_MONGO_URI=mongodb://127.0.0.1:27017/sprintpulse_test
CLIENT_ORIGIN=http://localhost:5173
```

### 3. Seed Sample Data (Optional, Recommended)

Populates 2 sample sprints (`Sprint 14 — Checkout & Reliability` and `Sprint 15 — Reporting & Team Workflows`) and 10 issues across statuses and priorities:

```bash
npm run seed
```

### 4. Run in Development Mode

Starts both the Express API (`http://localhost:5000`) and Vite React dev server (`http://localhost:5173`):

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

### 5. Build for Production

```bash
npm run build
NODE_ENV=production npm start
```

---

## Screenshots

### Kanban Board View & Sprint Metrics
![SprintPulse Kanban Board View](docs/screenshots/board-view.png)

### List / Table View
![SprintPulse List View](docs/screenshots/list-view.png)

### Issue Detail Drawer, Blocker Rule & Activity Audit Trail
![SprintPulse Issue Drawer](docs/screenshots/issue-drawer.png)

---

## Testing & Known Limitations

### Automated & Verified Checks

1. **Backend Integration Tests (`npm test`):**
   - Runs `node --test tests/*.test.js` using Supertest against an isolated MongoDB database (`sprintpulse_test`).
   - Covers: `/api/health`, Sprint date validation & duplicate prevention (`400`/`409`), Blocked status rule enforcement & automatic blocker resolution on completion, comment creation, regex-safe search filtering, metrics aggregation, sprint deletion reassignment to Backlog, and `400`/`404` malformed/missing resource handling (`5/5` passing).
2. **Frontend Lint & Production Build (`npm run lint` & `npm run build`):**
   - ESLint (`eslint src`) passes with zero errors/warnings.
   - Vite production bundle builds cleanly (`client/dist/`).
3. **End-to-End Browser Verification:**
   - Verified in headless Chrome against the running Vite + Express + MongoDB stack (`http://localhost:5173/`): search filtering, Board/List toggle, inline New Issue validation, issue creation, Blocked status transition with required reason, comment posting & audit trail rendering, and issue deletion with zero console errors or failed HTTP responses.

### Known Limitations

- **Single-Workspace Scope (No Auth/RBAC):** Actor names on comments/updates are user-entered strings rather than authenticated user sessions (JWT/OAuth).
- **No Drag-and-Drop Yet:** Status transitions use quick-select dropdowns on cards/rows and the detail drawer rather than HTML5 pointer drag-and-drop between columns.
- **No Real-Time WebSocket Sync:** Updates appear immediately for the active client; multi-user concurrent edits refresh on the next interaction or reload.
- **No Pagination Yet:** Queries return all matching issues for the selected sprint/filter scope; large datasets (>1,000 issues in one sprint) would benefit from cursor/page pagination.

---

## Code0 Usage Experience (VS Code)

> **Note before submission:** Complete **3–5 activities** in VS Code with the [Code0 extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) using [docs/CODE0_GUIDE.md](docs/CODE0_GUIDE.md), then replace the `[TODO]` entries below with your genuine observations, independent verification steps, and outcomes.

### Activity 1 — Due Date Support & Overdue Filtering
- **Goal / Prompt:** `[TODO: Summarize what you asked Code0 to implement for due dates & overdue filtering]`
- **How Code0 Helped:** `[TODO: Describe what code Code0 generated or modified and where it saved time or surfaced suggestions]`
- **What I Independently Verified:** `[TODO: e.g., Tested clearing dueDate to null, checked Done issues do not show Overdue badge, ran npm test and npm run build]`
- **Final Outcome:** `[TODO: State what shipped and any adjustments you made manually]`

### Activity 2 — RFC-4180 CSV Export with Formula-Injection Escaping
- **Goal / Prompt:** `[TODO: Summarize what you asked Code0 to build for CSV export]`
- **How Code0 Helped:** `[TODO: Explain how Code0 drafted the CSV serializer and UI button integration]`
- **What I Independently Verified:** `[TODO: Tested values starting with =, +, -, @ and embedded commas/quotes in raw CSV output; verified ESLint + Vite build]`
- **Final Outcome:** `[TODO: State final behavior and any fixes applied]`

### Activity 3 — Keyboard Shortcuts & Escape Dismissal
- **Goal / Prompt:** `[TODO: Summarize keyboard shortcuts & accessibility enhancement]`
- **How Code0 Helped:** `[TODO: Describe Code0's event listener / focus logic suggestions]`
- **What I Independently Verified:** `[TODO: Verified shortcuts do not trigger while typing inside inputs/textareas and Esc closes active modal/drawer]`
- **Final Outcome:** `[TODO: State final verified UX]`

### Activity 4 — Edge-Case API Integration Tests
- **Goal / Prompt:** `[TODO: Summarize edge-case test cases added with Code0]`
- **How Code0 Helped:** `[TODO: Explain how Code0 structured new node:test / supertest cases]`
- **What I Independently Verified:** `[TODO: Ran npm test and verified tests catch invalid storyPoints, whitespace comments, and bad sprint date patches]`
- **Final Outcome:** `[TODO: Record total passing test count and coverage improvements]`
