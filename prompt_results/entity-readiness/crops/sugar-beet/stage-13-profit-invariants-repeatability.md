# Stage 13 - Profit, invariants and repeatability

**Stage verdict: Partially functional technically; economic viability not established.**
**Evidence basis:** source-only; runtime **not re-probed**. No fixed-seed 365-day run was executed.

## Intended reality

Reconcile a fixed-seed sugar-beet year through seed (55,000 seeds/ac), N at 150 lb/ac, lime, weed/defoliation inputs, fuel, freight, insurance and custom work, then through the graded sale, receivables, inventory and NAV. The 35 t/ac x 4,800¢/t reference is a paper gross. Sugar percentage, tare, value factor, clamp rot and the plow must move the realised figure. A second season must prove the three-year rotation and pathogen pressure durable, and guard paths must fail safely (late planting, frost harvest, overlong clamp).

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Reference is an illustration | `catalog/data/crops/sugar_beet.json` (`35 t/ac`, `4800¢/t`, `cooperative_contract`) | source-verified |
| Costs post | seed/fertiliser consumption, fuel/wear (`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`), clamp Night debits, freight/haul | source-verified |
| Graded sale | `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| NAV/scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` | source-verified |
| Invariants across tick/year | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Rotation/pathogen memory | `ROTATION_INTERVAL_YEARS.sugar_beet = 3`; `rotationPathogenPressure`; bounded four-season history | source-verified |
| Mandatory plow durable | `PLOW_REQUIRED_AFTER_CROPS`; harvest sets, plant holds, till clears | source-verified |
| Guard paths fail safely | late planting (`finalPlantingCoverage`), frost harvest gate, overlong clamp (rot share + frozen multiplier), low sugar (grade) | source-verified |
| Bankruptcy gate | `src/farmbench/engine/scoring.ts#bankruptcyReason` | source-verified |

## End-to-end trace

- **Public tool/action:** the full season surface (`order_input`, `plant_field`, `fertilise_field`, `spray_field`, `harvest_field`, `store_root_crop`, sale tools, `end_day`/`end_phase`).
- **Schema/registration/availability:** per-domain groups; phase gating in `src/farmbench/tools/registry.ts#availableToolsForState`.
- **Handler:** `invokeTool` dispatch.
- **Engine mutation:** field, inventory, ledger, finance.
- **Scheduler/Night caller:** `src/farmbench/engine/tick.ts#runTick`; scheduler, market and finance systems.
- **Persisted state/invariants:** full `FarmState`.
- **Observation/alert:** `buildObservation`.
- **Ledger/NAV settlement:** `postLedgerEntry`; NAV in `scoreFarmRun`.

## Discrepancies and limits

- **SGB-01** caps the sucrose upside in cash; **SGB-02** breaks the zoned clamp path; **SGB-03/SGB-04** create channel and protection friction. An economic claim is premature.
- No run was executed, so no profitability, second-season or terminal-state claim is made.
