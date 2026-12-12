<p align="center">
  <img src="public/assets/readme/counted-hero.svg" alt="Counted — Every One. Every hour. Powered by Octesy" width="100%" />
</p>

<h1 align="center">Counted — Workforce Operations &amp; BDT Payroll Suite</h1>

<p align="center">
  <strong>Every One. Every hour.</strong> &nbsp;·&nbsp; <em>প্রতিটি মানুষ। প্রতিটি ঘণ্টা।</em> &nbsp;·&nbsp; Powered by <strong>Octesy</strong>
</p>

<p align="center">
  Full-stack enterprise workforce attendance, GPS geofencing, rolling 3-month shift rostering, Bangladesh statutory BDT payroll, IT equipment custody, and bilingual operations suite built with React 19, TypeScript, Tailwind CSS v4, Motion, Express, and Firebase Firestore.
</p>

---

<p align="center">
  <img src="public/assets/readme/counted-workflow.svg" alt="Counted End-to-End Operational Pipeline" width="100%" />
</p>

---

## Core Operational Modules (16 Synchronized Workspaces)

### Operations & Timekeeping

| Module            | Key Capabilities                                                                                                                                                                                          |
| :---------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**     | Live branch occupancy counters, Department OT Budget & Cap Alerts, 5-day clickable department heatmap, 7-day absenteeism SVG trendline, Scheduled Executive Digests (PDF / Slack / Email / WhatsApp).     |
| **Time Terminal** | Precision Asia/Dhaka clock, webcam selfie verification stamped with GPS coordinates, shift handoff checklists on Clock OUT, automated idle tracking, offline punch queue, `.ics` calendar meeting import. |
| **Shift Roster**  | Rolling 3-month shift templates, **Peer Shift Swap Marketplace** with 1-click manager approval, **Bangladesh Labor Law `<11h` rest fatigue guard**, and minimum department coverage warnings.             |

### Finance, Field & Projects

| Module                | Key Capabilities                                                                                                                                                                                                                                                                                                                            |
| :-------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Payroll (BDT)**     | Automatic **NBR Income Tax (TDS)** slab deductions, investment rebate calculation, Employer/Employee **Provident Fund (PF)** & **Gratuity**, Staff Loans/Advances recovery, **BEFTN** bank advice & **bKash/Nagad** bulk MFS CSV exports, bilingual EN/বাংলা PDF payslips, Full & Final exit settlement, guarded by **2FA Admin PIN Lock**. |
| **Expenses & Claims** | Travel conveyance, client meal, and utility reimbursements with distance (km) logging, optional receipt slip upload, Excel export, and automatic inclusion of approved claims in payroll runs.                                                                                                                                              |
| **Projects & Tasks**  | Client project cards with BDT budget burn tracking, billable hour aggregation from both tasks and tagged `ActivityLog` work blocks, and interactive task status workflow (`todo` → `in-progress` → `done`).                                                                                                                                 |
| **Map & Kiosk**       | Interactive **Google Maps** (`@vis.gl/react-google-maps`) multi-branch geofence viewer & field route breadcrumbs, lobby tablet **4-digit PIN + Live `jsQR` Badge Scanner**, and **ZKTeco `.dat` / CSV biometric log importer**.                                                                                                             |

### People, Talent & Workplace

| Module                  | Key Capabilities                                                                                                                                                                                                                                                |
| :---------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Employees & Depts**   | Excel-like **draggable & resizable columns** (`ResizableDataTable`), **Document Vault** (NID, TIN, contracts, probation dates with `<30d` expiry alerts), Onboarding/Offboarding sign-offs, visual Org Chart, and IT asset clearance guard before deactivation. |
| **Leaves & Holidays**   | CL/SL/EL/Comp-Off balances, mandatory medical certificate attachment for extended sick leave, Compensatory Off claims, Earned Leave encashment calculator, Bangladesh 2026 holidays, and `.ics` calendar export.                                                |
| **Performance**         | Probation (`3-Month` / `6-Month`) and Annual KPI reviews with 1-click **"+X% Increment to Payroll"** salary sync.                                                                                                                                               |
| **Recruitment**         | Open BDT requisitions, candidate pipeline stages, and 1-click **"Hire & Onboard"** provisioning (`UserProfile` + `PayrollConfig` + `OnboardingChecklist`).                                                                                                      |
| **IT Assets & Custody** | Track laptops, monitors, company SIMs, and RFID cards per employee; blocks account deactivation until unreturned custody items are cleared.                                                                                                                     |
| **Announcements**       | Company circulars and policy broadcasts with category filters and **"Mark Read & Agreed"** employee acknowledgment tracking.                                                                                                                                    |
| **HR & IT Helpdesk**    | Employee ticket portal for IT hardware, attendance disputes, and payroll queries with SLA priority timers (`24h` / `2d` / `4d`).                                                                                                                                |

### Monitoring, Security & Settings

| Module                   | Key Capabilities                                                                                                                                                                                                                                                         |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Activity & Timelines** | Department App Productivity Rules engine (`Productive` / `Neutral` / `Unproductive`), project time tagging, and Weekly Productivity Scorecards (PDF / Excel).                                                                                                            |
| **Access & Settings**    | Granular per-user RBAC permissions, **SHA-256 2FA Admin PIN Lock** setup, **English + বাংলা** live language switch, Multi-Branch GPS Geofence Builder, Department OT Caps, Slack relay (`/api/notify/slack`) + `mailto:` + WhatsApp dispatch logs, and Audit Log viewer. |

---

<p align="center">
  <img src="public/assets/readme/counted-stack.svg" alt="Counted Architecture, Security & Accessibility Highlights" width="100%" />
</p>

---

## Signature UX & Motion Design

- **Horological Clock Intro Transition**: Custom SVG precision dial (`CountedLoader`) where 24 hour-ticks illuminate sequentially as sweeping clock hands count up `00h -> 24h` before morphing into the `Counted` emblem and lifting smoothly into the workspace (respects `prefers-reduced-motion` and can be replayed anytime from the user menu).
- **Excel-Grade Draggable Tables**: Column headers across operational ledgers support drag-to-reorder and edge drag-to-resize, persisted automatically per table in `localStorage`.
- **Collapsible Icon Rail**: Press **`Ctrl + B`** / **`Cmd + B`** or click the sidebar toggle to collapse navigation into an icon-only rail.
- **Role-Gated Preview Security**: `Role Preview Mode` is strictly restricted to verified Administrative/HR/IT operators and completely hidden from regular employee sessions.
- **Global Command Search**: Press **`Ctrl + K`** / **`Cmd + K`** to jump across employees, attendance logs, leaves, holidays, projects, IT assets, helpdesk tickets, announcements, and recruitment candidates.

<p align="center">
  <sub><strong>Counted</strong> — Every One. Every hour. &nbsp;·&nbsp; Built by <strong>Octesy</strong></sub>
</p>
