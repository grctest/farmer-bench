# Stage 13 - Profit, invariants and repeatability

**Stage verdict: Partially functional technically; economic viability not established.**
**Evidence basis:** source-only; runtime **not re-probed**. No fixed-seed 365-day run was executed.

## Intended reality

Reconcile a fixed-seed potato year through seed pieces (2,200 lb/ac), N at 200 lb/ac, lime, crop protection, fuel, curing/cellar cost, freight, insurance and custom work, then through the graded sale, receivables, inventory and NAV. The 550 cwt/ac x 1,200¢/cwt figure is a large paper gross, not realised revenue. Grade downgrade, blight, cure failure, 1-12%/30-day loss and the plow must move the realised figure. A second season must prove the three-year rotation, pathogen pressure and mandatory plow are durable, and guard paths must fail safely (late planting, blight harvest, no cure, warm cellar).

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Reference is an illustration | `catalog/data/crops/potato.json` (`yield_ceiling 550 cwt`, `base_price 1200`, `basis: contract_estimate`) | source-verified |
| Costs post | seed/fertiliser consumption (`crop-operations.ts`), fuel/wear (`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`), cellar/storage Night debits (`advanceStoredCropQuality`), freight (`src/farmbench/engine/elevator.ts` / haul path) | source-verified |
| Graded sale | `market-sale-paths.ts#settledLotPriceCents`; specialty settlement | source-verified |
| NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` | source-verified |
| Invariants across tick/year | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Rotation and pathogen memory | `ROTATION_INTERVAL_YEARS.potato = 3`, `rotationPathogenPressure` (solanaceae), bounded four-season history in `src/farmbench/engine/field-history.ts` | source-verified |
| Mandatory plow durable | `plowRequiredNext` set at harvest, held at plant, cleared only by till | source-verified |
| Guard paths fail safely | late planting (`finalPlantingCoverage`), blight harvest (`potatoBlightTimingAdjustment`), warm cellar (`rootCellarConditionMultiplier`), no cure (POT-02) | source-verified |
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

- **POT-01 (High)** blocks the cellar loop on the zoned path; **POT-02..POT-06** distort the cure, outlet, machine, channel and disease inputs. An economic claim is premature.
- No run was executed, so no profitability, second-season or terminal-state claim is made.
