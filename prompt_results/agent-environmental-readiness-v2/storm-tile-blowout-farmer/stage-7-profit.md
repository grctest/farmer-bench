# Stage 7 — Profit

Question: does a fixed-seed 365-day year make drainage repairs consequential, or is blowout advisory-only?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` promises careful-vs-neglect counterfactuals; `lat.md/season-workflows.md` fixes 365 days.

## What works (source-verified)

- Blowout is not advisory in-engine: it cuts drainage coefficient by 85%, triggers a repair work order, reduces soil-water drainage and raises published sediment; repair costs 8% of install cost and restores coefficient (`tile-drainage.ts:178-195,545-582`).
- A lens id `storm-tile-blowout-farmer` exists with arms `['drained','blown-out']` (`lifecycle-drivers-environmental.ts:961-964`).

## What is broken / missing for an AI agent

- **High:** that lens is `soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', FERTILE, DEPLETED, ...)` (`lifecycle-drivers-environmental.ts:961-964`) — it patches soil fertility, never installs or blows out tile, never rolls storm weather and never calls `repair_tile`. `scenario-library.ts#runLensCounterfactual` (`:788`) defaults `days = 1`; `runAllLensCounterfactuals` (`:830-838`) uses the default. The published delta is unrelated to drainage.
- No 365-day driver compares repaired vs unrepaired tile under storm weather.
- Sediment loss is unpriced (stage 6), and the double-charge path (stage 4) means a careful agent can be penalized for repairing twice.

## How to fix

- Replace the lens with a `drainage_resilience` driver: install tile on a fixed seed, blow it out via storm weather in both arms, repair in the careful arm, and compare drainage coefficient, work operations completed, repair cash, soil water/trafficability days and NAV.
- Fix sediment pricing and repair idempotency before publishing profitability claims.
