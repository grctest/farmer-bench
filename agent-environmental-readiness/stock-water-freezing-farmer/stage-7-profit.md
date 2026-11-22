# Stage 7 — Profit

Does a fixed-seed 365-day year reward heater and reserve planning and punish frozen water through thirst and mortality, or is that cosmetic? **Neither cleanly.** Freeze really changes herd head and product output, but NAV prices a herd by its static `valueCents`, not by head, so thirst deaths barely reach the score; and no published fixed-seed year is profitable or exercises stock water at all.

## What works

- Freeze is consequential at the herd level: `updateLivestock` reduces `head` by graded shortfall mortality (`src/farmbench/engine/livestock.ts:228-237`) and scales `productUnits` by `productionSufficiency` (`:262-264`), so an unheated herd on a hard-freeze day produces less and fewer animals survive. Condition drift also moves (`:252-260`).
- Heater spend is a real cash cost: `installTroughHeater` posts a `repairs` ledger debit of $3,500 and updates `finance.cashCents` (`src/farmbench/engine/water-operations.ts:97-117,233-239`); `thaw` posts a `utilities` debit of `1800 * hours` cents (`src/farmbench/tools/livestock/registry-livestock.ts:1012-1052`). Both affect cash and therefore NAV immediately. [[lat.md/finance#Ledger]]
- Scoring is dual-basis and deterministic: `scoreFarmRun` always returns holding and forced-liquidation bases, with bankruptcy forcing liquidation (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]), so any cash effect is auditable.

## What is broken or missing for an AI agent

- **F-09 — no profitable fixed seed and no freeze scenario.** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 on seeds 1/2/3, all `profitable:false`, one harvested lot, driven by `scripted_farm_year`. `LIFECYCLE_DRIVERS` (`src/farmbench/runner/lifecycle-drivers.ts:61-157`) has no stock-water/freeze driver, and the only cold-weather scenario is a generic `Hard winter` stress pack (`src/farmbench/runner/scenario-library.ts:259`). There is no heater-vs-control counterfactual and no score band that rewards freeze resilience. [[lat.md/validity-evidence#Baselines]]
- **F-10 — thirst mortality is largely cosmetic to NAV.** The livestock NAV bucket sums `herd.valueCents` (`src/farmbench/engine/scoring.ts:195-197,256,272`), but the nightly tick reduces `head` without adjusting `valueCents` (`src/farmbench/engine/livestock.ts:234-237`; no `valueCents` write in `livestock-tick.ts`). Only explicit cull/sell paths scale `valueCents` by head (`src/farmbench/tools/livestock/registry-livestock-depth.ts:357-360,509-512`). A herd that loses half its head to thirst keeps the same NAV; the lost `productUnits` reach cash only if the agent separately calls `collect` and sells the product.
- **No asset credit for heaters.** `scoring.ts` has no `waterOps`, trough-heater or livestock-water NAV bucket, so heater purchases are pure cost in the score even when they prevent losses.
- **No profitability floor.** `scripts/check-reference-year.ts` recomputes the committed NAVs/profit/harvest counts but does not enforce a floor because the shipped economics do not clear one (`docs/reference/scripted-year-baseline.json`; [[lat.md/validity-evidence#Baselines]]). A freeze-aware agent cannot be shown to beat a naive one on the published metrics.

## How to fix

1. Price mortality into NAV: when `updateLivestock` reduces `head`, scale `herd.valueCents` by `head / priorHead` (the same rule the cull paths use at `registry-livestock-depth.ts:357-360`), or change `computeDetailedNav`'s livestock bucket to `valueCentsPerHead * head`. Add an invariant that `valueCents` is non-negative and monotone under mortality.
2. Add a `stock_water_freeze_response` lifecycle driver (`src/farmbench/runner/lifecycle-drivers.ts`) that, on seeds 1–3, waters and thaws one herd while leaving a matched herd unheated; publish a `DRIVER_BANDS` score band and assert the heated arm has higher terminal NAV.
3. Add a heater asset/expense reconciliation to `buildRunNavAudit` or `computeDetailedNav` so avoided losses are auditable, and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates once calibration lands.
4. Rebalance fixed household/rent costs and calibrated yields ([[lat.md/validity#Calibration and performance]]) so the reference year can clear the floor; do not invent arbitrary constants.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `scoring.ts:195-197,256,272,#scoreFarmRun`; `livestock.ts:228-237,252-264`; `livestock-tick.ts` (no `valueCents` write); `registry-livestock-depth.ts:357-360,509-512`; `water-operations.ts:97-117,233-239`; `registry-livestock.ts:1012-1052`; `lifecycle-drivers.ts:61-157`; `scenario-library.ts:259`. Runtime probe unavailable (environment EIO), see folder README.
