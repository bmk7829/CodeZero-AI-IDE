# Code0 Development Activity Guide (VS Code)

This guide defines **4 scoped, high-impact development activities** built cleanly on top of the working SprintPulse MERN codebase. Execute them in **VS Code** using the **Code0 extension** (`frigga.code0`), independently verify each change, and record your genuine findings in the **Code0 Usage Experience** section of `README.md` before pushing to GitHub.

---

## Setup in VS Code

1. Open this project folder (`c:\Users\bmk78\Documents\New folder`) in VS Code.
2. Install the **Code0** extension from the VS Code Marketplace (`frigga.code0`).
3. Ensure MongoDB is running and start the dev servers in a VS Code terminal:
   ```bash
   npm run dev
   ```
4. Commit the baseline codebase first (`git add . && git commit -m "chore: baseline SprintPulse MERN app"`) so you can review `git diff` after each Code0 activity!

---

## Activity 1 — Due Date Support & Overdue Issue Filtering (Full-Stack + Validation)

**Goal:** Allow issues to have an optional `dueDate`, highlight overdue non-`Done` issues in the UI, and support filtering `overdue=true` from the API.

- **Target Files:**
  - `server/src/models/Issue.js`
  - `server/src/validators/issueValidator.js`
  - `server/src/controllers/issueController.js`
  - `client/src/components/IssueModal.jsx`
  - `client/src/components/IssueCard.jsx`
  - `client/src/components/FilterBar.jsx`
- **What to Ask Code0:**
  - Add an optional `dueDate` (`Date | null`) field to `Issue`, validate it in `createIssueSchema` / `updateIssueSchema`, support `?overdue=true` (`dueDate < now && status !== 'Done'`) in `buildIssueFilter`, and expose a Due Date picker + Overdue badge + "Overdue Only" filter checkbox in React.
- **What to Independently Verify:**
  1. Check edge cases: What happens when `dueDate` is cleared (`""` or `null`) on edit? Does `Done` status suppress the "Overdue" highlight?
  2. Test `GET /api/issues?overdue=true` against seeded/new data.
  3. Run `npm test` and `npm run lint` + `npm run build` after changes.

---

## Activity 2 — RFC-4180 CSV Export with Formula-Injection Protection (Frontend / Utility)

**Goal:** Let users export the currently filtered sprint/backlog issues to a `.csv` file safely.

- **Target Files:**
  - `client/src/utils/csvExport.js` (new helper)
  - `client/src/components/FilterBar.jsx` (or `Header.jsx`)
  - `client/src/App.jsx`
- **What to Ask Code0:**
  - Create a pure `exportIssuesToCsv(issues, filename)` helper that formats Title, Status, Priority, Story Points, Assignee, Sprint, Tags, Blocker Reason, and Updated At, properly quotes commas/quotes/newlines (RFC-4180), and neutralizes spreadsheet formula injection (prefixing cells starting with `=`, `+`, `-`, `@` with `'`). Wire an **Export CSV** button in the filter bar.
- **What to Independently Verify:**
  1. Create a test issue whose title starts with `=1+1` and contains a comma and double quotes (`"API, v2"`).
  2. Export CSV and open the raw `.csv` file in a text editor to verify escaping and formula neutralization.
  3. Confirm `npm run lint` and `npm run build` pass with zero errors.

---

## Activity 3 — Keyboard Shortcuts & Escape Dismissal (Frontend UX & Accessibility)

**Goal:** Improve keyboard triage speed and modal/drawer accessibility.

- **Target Files:**
  - `client/src/App.jsx`
  - `client/src/components/FilterBar.jsx`
  - `client/src/components/IssueModal.jsx`
  - `client/src/components/SprintModal.jsx`
  - `client/src/components/IssueDrawer.jsx`
- **What to Ask Code0:**
  - Add global keyboard shortcuts when not typing inside an `input`, `textarea`, or `select`:
    - `Esc`: Close open `IssueDrawer`, `IssueModal`, or `SprintModal`.
    - `/`: Focus the issue search input.
    - `n`: Open the **New Issue** modal.
  - Display a subtle keyboard hint (`/` to search · `n` new issue) in the filter bar or footer.
- **What to Independently Verify:**
  1. Verify pressing `n` or `/` while typing inside a modal input or comment box does **not** hijack typing.
  2. Verify `Esc` closes only the active modal/drawer cleanly.
  3. Run `npm run lint` and `npm run build`.

---

## Activity 4 — Edge-Case Integration Tests & Regression Verification (Backend Testing)

**Goal:** Expand automated test coverage around boundary validation and concurrent/sequential audit log transitions.

- **Target Files:**
  - `server/tests/api.test.js`
- **What to Ask Code0:**
  - Add integration test cases covering:
    1. Creating an issue referencing a non-existent `sprintId` returns `404` (`SPRINT_NOT_FOUND`).
    2. Updating `storyPoints` to invalid values (`-1`, `101`, `2.5`) returns `400` (`VALIDATION_ERROR`).
    3. Posting a whitespace-only comment (`"   "`) returns `400` (`VALIDATION_ERROR`).
    4. Updating a Sprint's `endDate` alone to be earlier than its existing `startDate` returns `400` (`VALIDATION_ERROR`).
- **What to Independently Verify:**
  1. Run `npm test` and check that every new test genuinely fails if the corresponding validation check is temporarily bypassed (proving no false positives).
  2. Review `git diff` to verify tests clean up `sprintpulse_test` properly and stay isolated from dev data.
