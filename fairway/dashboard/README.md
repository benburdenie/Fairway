# ⛳ Fairway — Golf Analytics Dashboard

The React/TypeScript frontend for the Fairway golf analyzer. Connects to the [Fairway API](../fairway-api) and provides a dark-themed performance dashboard with AI coaching integration.

## What it does

- **Dashboard overview** — scoring average, handicap estimate, GIR %, and avg putts at a glance
- **Score history chart** — line chart showing your last N rounds with recharts
- **Game profile radar** — spider chart mapping GIR, FIR, putting, scoring, and consistency
- **AI coaching panel** — one click to run a Claude trend analysis across your recent rounds
- **Round history** — list of all rounds with score-to-par badges, click through to full detail
- **Round detail view** — per-hole scorecard, color-coded bar chart, and Claude coaching for that specific round
- **Log round modal** — form to add a new round with optional stats (GIR, FIR, putts, course rating/slope)

---

## Tech stack

| | |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Charts | Recharts |
| Icons | Lucide React |
| Dates | date-fns |
| Styling | CSS-in-JS (inline + `<style>` blocks, no external framework) |

---

## Quickstart

```bash
cd fairway-dashboard
npm install

# Point at your API
echo "VITE_API_URL=http://localhost:8000" > .env.local

npm run dev
# → http://localhost:5173
```

Make sure the [Fairway API](../fairway-api) is running first (`docker compose up` in the api directory).

---

## Project structure

```
src/
├── App.tsx              # Auth context + root router
├── lib/
│   └── api.ts           # Typed fetch wrapper for all API calls
├── types/
│   └── index.ts         # Shared TypeScript types (Round, HoleScore, Insight, etc.)
└── components/
    ├── Dashboard.tsx    # Main view — stats, charts, rounds list, AI panel
    ├── RoundDetail.tsx  # Hole-by-hole scorecard + per-round Claude coaching
    ├── LogRoundModal.tsx # New round form
    └── Login.tsx        # Auth screen (login + register)
```

---

## Key implementation notes

**Auth flow:** JWT token stored in `localStorage`. The `api.ts` wrapper injects `Authorization: Bearer <token>` on every request. The `AuthContext` in `App.tsx` manages login/logout state without any external state library.

**Data fetching:** `Promise.allSettled` is used for parallel requests (rounds + trends on dashboard load) so a failed trends call doesn't block the round list from rendering. Loading and error states are handled per-component.

**Recharts + dark theme:** Charts use explicit `fill` / `stroke` colors rather than CSS variables since recharts renders to SVG and doesn't inherit CSS. Grid lines use `rgba` white values for subtle contrast.

**Score colors:** Score-to-par values are mapped to a color scale — eagles are purple, birdies green, pars gray, bogeys yellow, doubles orange, worse red. Applied consistently across the bar chart and scorecard table.

**No routing library:** The app uses a simple `selectedRoundId` state flag to switch between the dashboard and round detail view. Kept intentionally simple — adding React Router would be a 15-minute lift.

---

## Screenshots

*(Add after deployment — works well on Vercel with `VITE_API_URL` set to your deployed API)*
