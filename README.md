<p align="center">
  <img src="public/assets/readme/counted-hero.svg" alt="Counted — Every One. Every hour. Powered by Octesy" width="100%" />
</p>

<h1 align="center">Counted — Workforce Operations &amp; BDT Payroll Suite</h1>

<p align="center">
  <strong>Every One. Every hour.</strong> &nbsp;·&nbsp; <em>প্রতিটি মানুষ। প্রতিটি ঘণ্টা।</em> &nbsp;·&nbsp; Powered by <strong>Octesy</strong>
</p>

<p align="center">
  Full-stack enterprise workforce attendance, GPS geofencing, rolling 3-month shift rostering, Bangladesh statutory BDT payroll, IT asset custody, white-label workspace branding, offline license activation, and Windows desktop (.exe) packaging built with React 19, TypeScript, Tailwind CSS v4, Motion, Express, Electron, and Firebase Firestore.
</p>

---

<p align="center">
  <img src="public/assets/readme/counted-workflow.svg" alt="Counted End-to-End Operational Pipeline" width="100%" />
</p>

---

## Commercial Distribution & White-Label Highlights

- **First-Run Setup Wizard (Clean Company vs. Demo Mode)**: Launch straight into a clean production onboarding flow—entering Company Name, primary GPS branch, shift policy, holidays, and Admin profile with zero fake sample records—or switch to the interactive Bangladesh demo dataset for evaluation.
- **Offline License Activation & 14-Day Evaluation Gate**: Supports offline-verifiable **ECDSA P-256** tokens (`CTD1...`) and compact checksum license keys (`OCT-...`) via `scripts/generate-license.mjs`, alongside an automatic 14-day local evaluation window.
- **White-Label Branding & Custom Navbar Logo**: Upload a bounded PNG/JPG company logo directly inside **Settings** to appear beside your organization name in the top bar, plus live **Brand Accent** and **Top Navbar** theme color pickers with instant preview and one-click reset.
- **Windows Desktop Shell (`.exe`) & Auto-Updater**: Ships with embedded static + API server (`electron/main.cjs`, `electron/preload.cjs`), zero auto-DevTools, System Tray **Clock ON / Clock OUT** shortcuts, native OS idle detection via `powerMonitor.getSystemIdleTime()`, NSIS & Portable `.exe` targets, and GitHub Releases updates powered by `electron-updater`.

---

## Core Operational Modules (16 Synchronized Workspaces)

### Operations & Timekeeping

| Module            | Key Capabilities                                                                                                                                                                                                                 |
| :---------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**     | Live branch occupancy counters, Department OT Budget & Cap Alerts, 5-day clickable department heatmap, 7-day absenteeism SVG trendline, Scheduled Executive Digests (PDF / Slack / Email / WhatsApp).                            |
| **Time Terminal** | Precision `Asia/Dhaka` clock, webcam selfie verification stamped with GPS coordinates, shift handoff checklists on Clock OUT, automated browser + desktop OS idle tracking, offline punch queue, `.ics` calendar meeting import. |
| **Shift Roster**  | Rolling 3-month shift templates, **Peer Shift Swap Marketplace** with 1-click manager approval, **Bangladesh Labor Law `<11h` rest fatigue guard**, and minimum department coverage warnings.                                    |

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

| Module                   | Key Capabilities                                                                                                                                                                                                                                                                                                                                                   |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Activity & Timelines** | Department App Productivity Rules engine (`Productive` / `Neutral` / `Unproductive`), project time tagging, and Weekly Productivity Scorecards (PDF / Excel).                                                                                                                                                                                                      |
| **Access & Settings**    | Granular per-user RBAC permissions, **SHA-256 2FA Admin PIN Lock**, **English + বাংলা** live language switch, **Top Navbar Logo & Color Customizer**, Multi-Branch GPS Geofence Builder, Setup Wizard & License Manager, Desktop `.exe` Script & Auto-Updater panel, Slack relay (`/api/notify/slack`) + `mailto:` + WhatsApp dispatch logs, and Audit Log viewer. |

---

<p align="center">
  <img src="public/assets/readme/counted-stack.svg" alt="Counted Architecture, Security & Accessibility Highlights" width="100%" />
</p>

---

## Signature UX & Motion Design

- **C-Aperture Chronograph Bootloader (`CountedLoader`)**: Precision faceted obsidian emblem featuring a counter-rotating 60-tick chronograph bezel, teal-to-amber C-aperture sweep, rolling `00:00 → 24:00` chronometer readout, customized company logo/name reveal, and split-horizon exit curtains (respects `prefers-reduced-motion` and supports instant workspace entry).
- **True Unicode Bilingual Engine (`English` + `বাংলা`)**: Live UI labels, Bengali numeral & date localization, Bengali status badges, and clean Chromium Unicode PDF printing across payslips, digests, and attendance reports.
- **Excel-Grade Draggable Tables**: Column headers across operational ledgers support drag-to-reorder and edge drag-to-resize, persisted automatically per table in `localStorage`.
- **Global Navigation & Productivity Shortcuts**:
  - **`Ctrl + K` / `Cmd + K`** — Global command search across staff, logs, holidays, projects, assets, tickets, announcements, and candidates.
  - **`Ctrl + B` / `Cmd + B`** — Collapse/expand the sidebar into a compact icon rail.
  - **Global Back-to-Top** — Instant scroll-to-top button across all 16 menus.
- **Role-Gated Preview Security**: `Role Preview Mode` is restricted to verified Administrative/HR/IT operators and hidden from regular employee sessions.

---

> **Server & Offline Readiness:** Runs on `http://localhost:3000` (`server.ts` serves `/api/health`, `/api/notify/slack`, and the Vite client). Works immediately offline with zero required secrets via `localStorage` + IndexedDB/PWA queue, with optional Google Workspace / Firebase Firestore cloud sync.

---

<p align="center">
  <sub><strong>Counted</strong> — Every One. Every hour. &nbsp;·&nbsp; Built by <strong>Octesy</strong></sub>
</p>
