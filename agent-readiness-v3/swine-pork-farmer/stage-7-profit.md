# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day grow-out should pay back feed, housing, health and processing costs, and the agent should be able to see NAV/score and the levers that change it. `lat.md/scoring#NAV and outcomes` cites `scoreFarmRun`, `computeNav`, `forcedLiquidationNav`; `lat.md/tool-domains#Registry groups` notes `get_profit_levers`; `lat.md/validity-evidence#Baselines` records the reference result and the absence of a profitability floor; `lat.md/agent-readiness` notes that fixed-cost/yield calibration remains open by external data decision.

## Fresh seed-1 result

Full managed season through `createRun({ seed: '1' })` → `createSession` → `invokeTool`:

- Bought 40 weaner pigs at 30,000¢/head (12,000,000¢) on day 1; ordered 30,000 kg cattle-grain plus soy-meal/fodder-roots/mineral-mix.
- Watered and fed a complete four-component ration daily; pigs reached **131.9 kg by day 153** (calibrated market weight ~120–165 kg), confirming a single season reaches market weight.
- Sold all 22 surviving head via `send_to_processing` on day 243 for **395,703¢** (~17,986¢/head).
- Final NAV (day 365, holding basis) = **20,856,601¢** vs opening **26,586,000¢** → **profit = −5,729,399¢** (about −$57k).

## What works now

- Every stage is real and settles: purchase posts ledger and cash (`accountBalanceCents`), feed/water mutate herd reserves and health, growth mutates `avgWeightKg`, processing mints saleable lots, and both sale paths post receivables/cash with grade and welfare adjustments.
- Curing adds a genuinely settled revenue path (probe: 118,560¢ from a processed batch), so the optional value-added loop is functional, not a notice.
- NAV is observable via `snapshot(run)` (`src/farmbench/engine/facade.ts#snapshot`), and `get_profit_levers` publishes candidate levers (`src/farmbench/tools/registry/profit-levers.ts`).

## What is broken or missing now

- **SP-5 (High, STILL OPEN): no profitable pig-only year.** Even with near-optimal daily management, the season loses ~5.73M¢. Weaner purchase (30,000¢/head, `src/farmbench/catalog/data/animals/animals.json:110`) exceeds the dressed live-weight payout (~18,000¢/head, `src/farmbench/tools/registry/markets.ts:1492`), and fixed household draw / rent / feed cost exceed remaining revenue. `scripts/check-reference-year.ts` records the reference loss but enforces no profitability floor (`lat.md/validity-evidence#Baselines`). This needs external economic calibration, not a code tweak with arbitrary constants.
- **SP-18 (Medium, NEW): cured-good markup is an artifact.** The only apparently large margin (curing, 3,000¢/kg vs 165¢/kg raw pork) is uncalibrated; it should not be used as justification that the strategy can pay.
- **Early attrition (SP-19) reduces the sellable cohort.** On seed 1, unwatered day-1/2 mortality cut 40 head to 22 before the first feed; even with perfect subsequent care, the lost head cannot be recovered, directly worsening the profit line.
- **NAV bucket coverage.** `get_profit_levers` and `buildObservation` publish generic herd/processing levers, but no pork-specific "you are X kg from market, sell via send_to_processing" decision aid (see stage 1, SP-8).

## Exact fixes

1. Recalibrate weaner purchase price, FCR, market weight and per-head payout in `src/farmbench/catalog/data/animals/animals.json` and `src/farmbench/tools/registry/markets.ts#send_to_processing` so a correctly managed pig grow-out clears a published margin; then add a pig path to `docs/reference/` and a profitability floor in `scripts/check-reference-year.ts`. Treat this as an external-data decision, as recorded in `lat.md/agent-readiness`.
2. Recalibrate the cured-good register (stage 6 fix 1) before counting curing revenue in the profitability model.
3. Surface day-1 water urgency (stage 1 fix 3) so a competent agent can preserve the full cohort.
4. Add a pork-specific `readyForMarket`/`send_to_processing` opportunity in `src/farmbench/engine/profit-opportunities.ts` so the agent can time the sale at peak weight.
