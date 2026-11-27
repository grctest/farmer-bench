# Stage 6 — Harvest settlement

**Functional.** Heat and shatter multipliers are folded into stand quality and final harvested yield, then into graded lots, cash and dual-basis NAV.

## Design intent

`lat.md/crops.md#Yield and harvest` describes stress factors into `harvestedYield`; `lat.md/scoring.md#NAV and outcomes` defines settlement; `lat.md/events-markets#Markets and prices` covers sale by lot.

## What works

- `thermalQuality` (including `floweringHeatFactor`) is sampled into the quality accumulator each tick and feeds `seasonQualityIndex` and `growthSufficiency` (`agronomy.ts:1204-1208`; `phenology.ts:371-408,389-404`).
- A heat-killed stand is set to `stage:'failed'` with `cumulativeQuality ≤ 0.02` (`agronomy.ts:1123-1136`), so almost no biological yield is carried into harvest; replanting is possible.
- At harvest, `biologicalYieldPerAcre = min(yieldPotential, yieldPotential × cumulativeQuality)` (`crop-completion.ts:815-816`) and `harvestedYieldPerAcre` applies handling and calibrated shatter factors (`:837-868`), minting a graded lot and settling nutrients.
- The scripted driver dries/hauls and sells graded lots via `sell_spot`, producing cash; `scoreFarmRun` (`scoring.ts#scoreFarmRun:718`) marks inventory/cash/receivables into NAV. `docs/reference/scripted-year-baseline.json` records one harvested lot per seed.

## What is broken / missing for an AI agent

- No settlement breakdown attributes bushel loss to heat vs shatter vs other quality categories; `shatterLossPct` is in harvest result data but heat loss is only implicit in `cumulativeQuality`.
- `deathCause: 'heat'` is written on the stand (`agronomy.ts:1130`) but does not reach any tool read, so the agent cannot explain a failed stand or decide to replant with full information.
- Profit consequence for a heat-aware plan is unproven on seed 1 (stage 7).

## How to fix

Record an explicit `heatLossPct` alongside `shatterLossPct` in harvest result data and observation, and surface `deathCause` through `FieldObservation` and the work-order result. Keep the canonical `yieldPotential × cumulativeQuality` settlement unchanged while adding the attribution fields.

Citations: [[lat.md/crops#Yield and harvest]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/tool-catalog#Observation and memory]].
