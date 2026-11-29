# GridPulse

**Risk-based electrical asset management and budget-constrained maintenance planning for power utilities.**

🔗live - https://grid-pulse-assets-manager-g4y5.vercel.app

GridPulse helps grid engineers prioritize which substation assets to **replace**, **maintain**, or **monitor** by scoring every asset on Probability of Failure (PoF) × Consequence of Failure (CoF) and optimizing interventions against a real-world capital budget.

---

## The Problem

Power utilities manage hundreds of aging substation assets—power transformers, circuit breakers, switchgear, surge arresters, protection relays, and station batteries—under tight capital and maintenance budgets. Most teams still run into three recurring bottlenecks:

* **Age-only replacement wastes capital:** Replacing equipment strictly by age retires healthy units early while leaving heavily stressed, poorly maintained units in service.
* **Flat lists hide criticality:** A degraded asset serving 50,000 customers with no backup poses a very different operational risk than a similar unit with redundancy.
* **Maintenance decisions are disconnected from budget:** Engineering teams know what needs attention, but translating technical risk into an actionable plan within a fixed rupee budget usually falls back to manual spreadsheets.

---

## What Was Built

GridPulse turns raw substation inventory and maintenance history into a ranked, explainable intervention plan:

1. **Deterministic Risk & Health Scoring:** Evaluates each asset's health index, probability of failure, consequence of failure, and overall risk score, paired with plain-English reasoning explaining *why* an asset was flagged.
2. **Budget-Constrained Action Planner:** Takes an interactive rupee budget (up to ₹25 Cr) and ranks interventions by risk reduction per rupee spent, separating **Selected**, **Deferred (over budget)**, and **No-cost** actions in real time.
3. **Closed-Loop Maintenance Tracking:** Logging an inspection, repair, overhaul, or test updates the asset's condition and immediately recalculates scores, dashboard KPIs, and budget plans across the application.
4. **Production-Minded Engineering:** Built with a bounded server-side response cache with write invalidation, route/row hover prefetching, lazy-loaded charts, locale-aware Indian currency/number inputs (`en-IN`, `₹`, Lakh/Crore), and explicit error/retry states.

---

## Key Features

### Network Risk Dashboard
* **KPI Summary:** Instant view of total assets, recommended replacements, maintenance backlog, and average fleet health index.
* **Interactive Risk Matrix:** Scatter plot mapping every asset by **PoF (%)** vs. **CoF (%)** with custom tooltips showing asset name, risk score, and coordinates.
* **Highest-Risk Watchlist:** Direct drill-down into the top 5 highest-risk assets across the network.

### Budget Action Planner
* **Live Budget Simulation:** Debounced budget slider (`₹0` to `₹25 Cr`, `₹10 L` steps) recalculates selected and deferred work without flooding the API.
* **Category Filtering & KPIs:** Filterable tabs (`All`, `Replace`, `Maintain`, `Monitor`, `Deferred`) with synchronized Budget, Used, Remaining, and Risk Reduced metrics.
* **Explainable Decisions:** Every plan card displays rank, risk progress bar, compact/full INR cost, and an expandable **"Why?"** rationale.

### Asset Inventory & Detail Workspace
* **Multi-Facet Filtering:** Debounced text search combined with asset type, condition, and substation filters.
* **Asset Onboarding:** Validated creation form with local-timezone date checks and custom `NumericInput` formatting (Indian comma grouping, cursor-position preservation, scroll-wheel guard).
* **Asset Deep Dive:** Health index, factor-by-factor **Score Breakdown** bar chart, chronological maintenance timeline with highlight feedback on new entries, and inline maintenance logging.

---

## Architecture

GridPulse uses a decoupled client-server architecture with centralized risk computation on the backend and a cache-aware React SPA on the frontend.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         React SPA (client/)                          │
│                                                                      │
│  Pages: Dashboard · Inventory · AssetDetail · ActionPlan             │
│  State & Cache: TanStack Query (hover prefetch + scoped stale data)  │
│  Charts: Lazy-loaded Recharts (RiskMatrix, ScoreBreakdownChart)      │
│  HTTP Layer: Axios client with VITE_API_URL configuration guard      │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ REST / JSON
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       Express API (server/)                          │
│                                                                      │
│  Middleware: CORS allowlist (403 on reject) · Centralized Error Hdlr │
│  Controllers: Assets · Substations · Dashboard · Action Plan         │
│  Cache: Bounded in-memory responseCache (auto-cleared on mutations)  │
│  Domain Services: Risk Scoring Engine · Value-Density Budget Planner │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│                      Relational Data Store                           │
│           Substations ──< Assets ──< MaintenanceLogs                 │
└──────────────────────────────────────────────────────────────────────┘
```

### Architectural Decisions
* **Server-Side Scoring as Single Source of Truth:** Risk scores, rankings, and plan selections are computed on the backend so all clients and summary endpoints stay consistent.
* **Bounded Response Caching:** Read-heavy endpoints (dashboard summary, budget plans) are cached in a size-capped in-memory `Map` (FIFO eviction) and invalidated automatically on every asset or maintenance write.
* **Aligned Query Keys & Prefetching:** Empty filter values are stripped before constructing TanStack Query keys so hover prefetches in `Navbar` and `AssetTable` warm the exact cache entries used by `Inventory` and `AssetDetail`.
* **Bundle Discipline:** Recharts views are code-split via `React.lazy` + `Suspense`, keeping initial load lightweight.

---

## Risk Scoring & Prioritization Model

Each asset is scored along two dimensions:

* **Probability of Failure (PoF):** Derived from asset age relative to expected lifespan, current physical condition (`GOOD`, `FAIR`, `POOR`, `CRITICAL`), and maintenance history.
* **Consequence of Failure (CoF):** Derived from operational criticality (`LOW`, `MEDIUM`, `HIGH`), customers served, replacement cost, and backup redundancy (`hasBackup`).

From PoF and CoF, the engine produces:
* **Health Index (0–100%)** and **Risk Score**
* **Recommended Action:** `REPLACE`, `MAINTAIN`, or `MONITOR`
* **Budget Optimization:** Candidate actions are ranked by **value density** (`riskReduction / cost`, with zero-cost risk reductions prioritized first) and greedily packed into the available budget. Items exceeding the remaining budget are surfaced under **Deferred** so engineers can see the exact trade-offs.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, React Router, TanStack Query, Axios, Recharts |
| **Backend** | Node.js, Express, REST API |
| **Database**| Supabase |

---


## Structure

```text
GridPulse/
├── client/
│   ├── public/
│   │   └── GridPulse_logo.png
│   ├── src/
│   │   ├── api/            # Axios instance, VITE_API_URL guard, API helpers
│   │   ├── components/     # AssetTable, RiskMatrix, ScoreBreakdownChart, NumericInput, Toast, etc.
│   │   ├── pages/          # Dashboard, Inventory, AssetDetail, ActionPlan
│   │   ├── utils/          # en-IN currency & local date formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── index.html
└── server/
    └── src/
        ├── controllers/    # Route handlers for assets, plan, dashboard, substations
        ├── middleware/     # Centralized error handler
        ├── services/       # Risk scoring and budget planner services
        ├── utils/          # Bounded responseCache
        └── app.js
```


```
## Getting Started

### Prerequisites
* Node.js 18+
* npm

### 1. Clone the repository
```bash
git clone https://github.com/Gulnawaj/GridPulse-assets-manager
cd GridPulse
```

### 2. Configure & start the backend
```bash
cd server
npm install
```

Create a `.env` file in `server/` (adjust values to match your environment):
```env
PORT=4000
CORS_ORIGIN=http://localhost:5173
# Add your database connection string if applicable 
```

Start the server:
```bash
npm run dev
```

### 3. Configure & start the frontend
```bash
cd ../client
npm install
```

Create a `.env` file in `client/`:
```env
VITE_API_URL=http://localhost:4000/api
```

Start the Vite dev server:
```bash
npm run dev
```

### 4. Run tests & production build
```bash
# Backend unit tests
cd server && npm test

# Frontend production build
cd client && npm run build
```


