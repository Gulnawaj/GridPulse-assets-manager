# GridPulse — Substation Asset Inventory Planner

Risk-based planner for **synthetic** substation asset data. It calculates Health Index, PoF, CoF and Risk (PoF × CoF), then recommends Replace, Maintain or Monitor with a numeric explanation.

## Run locally

1. Copy `server/.env.example` to `server/.env` and provide Supabase pooled `DATABASE_URL` and direct `DIRECT_URL` values.
2. `npm install --prefix server`; `npm install --prefix client`
3. `npm --prefix server run db:generate`; `npm --prefix server run db:migrate -- --name init`; `npm --prefix server run db:seed`
4. In two terminals:
   - Server: `npm start` (or `npm run dev` for auto-restart), from `server`.
   - Client: `npm run dev`, from `client`.
5. Open Vite's displayed URL (normally `http://localhost:5173`). The server health check is available at `http://localhost:4000/api/health`. Run tests with `npm test`.

## Architecture
`React dashboard → Express REST API → Prisma → Supabase PostgreSQL`. Scoring, planning and reasoning are pure server services. All tunable weights and thresholds are in `server/src/config/scoring.config.js`.

## Decisions and assumptions

- Data is explicitly synthetic; it must not drive operational decisions without engineering review.
- Asset condition is the latest field on Asset; adding a maintenance record with `conditionAfter` updates it.
- The planner applies the requested greedy risk-reduction-per-rupee heuristic. It is quick and explainable but is **not guaranteed optimal** for a knapsack problem; an optimizer may find a better portfolio.
- Actions follow risk ≥45/Critical = Replace, ≥20 = Maintain, otherwise Monitor. Maintenance is 5% of replacement cost and reductions are 90%/35%, configurable.

## Deploy to Vercel

1. Create the server Vercel project first with Root Directory set to `server`. Set `DATABASE_URL`, `DIRECT_URL`, `NODE_ENV=production`, and `FRONTEND_URL` (you can update this after creating the client project).
2. Create the client Vercel project with Root Directory set to `client`. Set `VITE_API_URL=https://<server-domain>/api` and deploy.
3. Set the client deployment origin as `FRONTEND_URL` on the server, then redeploy the server.
4. Run Prisma migrations and seed data only from a trusted local environment using `DIRECT_URL`; do not run migrations or seeding in Vercel builds.

Troubleshooting:

- CORS errors: confirm `FRONTEND_URL` exactly matches the client origin and redeploy the server.
- 404 after refresh: confirm the client project Root Directory is `client` and its SPA rewrite is deployed.
- Prisma engine not found: ensure the server build ran `prisma generate` and uses Node 22.
- Cannot reach database: check both Supabase connection URLs and allow Vercel network access.
- Cold start: the first serverless request may take longer; retry the health endpoint.
