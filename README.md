# OMSU SSG QR Attendance System

QR-based attendance for the OMSU Supreme Student Government, San Jose Campus.
Admins manage students, officer accounts, events and QR cards. Scanner officers check students in and out.

> **Status:** Milestone 0 complete (cleanup). The app still runs on **mock in-memory data**: refreshing the page resets everything, and the demo logins (`admin` / `admin123`, `nash` / `scan123`) only work in the mock. The real backend arrives in Milestones 1 to 5. **Do not deploy this build.**

## Requirements
- Node.js 22 and pnpm 10
- A browser with camera access (HTTPS or `localhost`)

## Commands
| Command | What it does |
|---|---|
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start the dev server at http://localhost:5173 |
| `pnpm typecheck` | Type-check the code |
| `pnpm test` | Run the unit tests |
| `pnpm build` | Production build into `dist/` |
| `pnpm preview` | Serve the production build locally |

## Project layout
- `src/pages/` one file per screen
- `src/components/` shared UI (buttons, tables, modals, toasts)
- `src/store/AppStore.tsx` all app state; this is where backend calls will replace the mock logic
- `src/services/` pure business logic (easy to test)
- `src/data/mock.ts` mock data (to be removed once the backend is connected)

## Dev-only helpers
Demo login buttons, "Simulate a scan", "Try sample data" and "Simulate live scans" only appear in `pnpm dev`. They are removed from production builds and will be deleted when the real implementations replace them.

## Roadmap
See the technical blueprint (Milestones 0 to 8).
