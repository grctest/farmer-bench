# Stage 5: Effect on persisted state

**Stage verdict: Not functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The branch exists in the closed switch in `applyAutomationEffect` and `AUTOMATION_ASSET_EFFECTS` labels it `night_effect`. |
| Reachable | FAIL | `autoGrainDrying` requires `state.dryer`, and no tool, opener or Night pass ever creates `state.dryer`. |
| Executed | FAIL | Every production Night returns early with `AUTOMATION_NO_DRYER`. |
| Effective | FAIL | No inventory, moisture, grade, wet-holding clock, fuel or ledger variable changes. |
| Observable and recoverable | PARTIAL | The no-op notice names `manage_storage`; there is no dryer-acquisition tool to name. |
| Settled and durable | FAIL | No batch is recorded and no fuel posts; `dryingBatches` and `dryer.fuelGallonsAvailable` are untouched. |
| Repeatable and economical | FAIL | The controller charges fixed costs while producing nothing. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | Indirect: `set_automation` (rule) plus the Night tick; the manual alternative is `manage_storage action=dry_batch`. |
| Registration/availability predicate | Rule enabled + asset serviced + `powerAvailable`; then `applyAutomationEffect('grain_dryer_controller')`. |
| Handler | `src/farmbench/engine/automation-effects.ts#autoGrainDrying` via `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`. |
| Engine mutation | `state.dryer` gate → Night window plan → `planDryerBatch` → `settleNightDriedLot` (`dryGrainLot`, grade, heat damage, wet-clock clear) → `recordFinishedDryingBatch` → once-keyed fuel posting → tank burn. |
| Scheduler/Night caller | `src/farmbench/engine/automation.ts#runNightAutomations` (scheduler slot, before markets). |
| Persisted state/invariants | `inventory`, `dryingBatches` (validated by `assertDryingBatchState`), `dryer.fuelGallonsAvailable` (validated by `assertDryerAssetState`), `ledger`, `finance.cashCents`. |
| Observation | `AUTOMATION_NO_DRYER` / `AUTOMATION_GRAIN_DRIED` notices; execution log in `lastAutomationNight`. |
| Ledger/NAV settlement | `fuel_expense` debit / `cash` credit behind `dryerBatchOnceKey`; inventory value re-priced by dry matter. |
| Exact source symbol | `src/farmbench/engine/automation-effects.ts#autoGrainDrying`, `#settleNightDriedLot`, `#AUTO_DRYER_TARGET_MOISTURE_PCT`. |

## Entity-specific checks

- **The branch is complete when the dryer exists.** It moves wet `bu` lots toward the per-crop catalog `safeMaxPct` (falling back to `AUTO_DRYER_TARGET_MOISTURE_PCT = 15`) within the Night window and the `MAX_DRYER_BUSHELS_PER_CALL` (5,000 bu) cap, prices fuel with `dryerBatchFuelGallons` and `fuelDeliveryCostCents`, records batches, and clears the wet-holding clock. No invented per-night drying rate or per-point fee is cited: the rate is `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`/persisted capacity and the fuel is `DRYER_FUEL_GALLONS_PER_BU_PER_POINT`.
- **The 15% target is a fallback, not the universal target.** `targetFor` reads `grainMoistureBandsForCrop(cropId).safeMaxPct` first; corn is 15, soybean 13, wheat 13.5. `AUTO_DRYER_TARGET_MOISTURE_PCT` applies only when the catalog has no band (GDC-15 note).
- **No production writer of `state.dryer`.** An exhaustive search of `src/` finds only readers: `manage_storage` (`refuel_dryer`, `dry_batch`), `serviceDryer`, `dryerAuctionSettlement`/`withDryerDisposed`, `assertDryerAssetState`, the Elysia observation projection, and the controller itself. The only constructors are test fixtures (e.g. `tests/unit/entity-readiness/equipment-grain-dryer.test.ts`). `serviceDryer`, `dryerAuctionSettlement` and `withDryerDisposed` have no caller at all (GDC-01).
- **Downstream reads exist but never receive a delta.** `clearWetClockIfDry` feeds the market Night shrink (`grainNightShrinkLoss` reads `wetHoldingLimitHours`), and `effectiveGradeForLot` reads moisture/DON at sale. The scheduler slot runs before `markets` in `CANONICAL_SYSTEM_ORDER`, so a real drying delta would be consumed the same Night - the seam is ordered correctly; only the producer is missing.
- **Heat damage and mycotoxin.** `settleNightDriedLot` applies `heatDamageShare` from `effectiveDryingAirTempC` and `MAX_DRYING_AIR_TEMP_C`; lowering moisture lowers the mycotoxin index at sale. Both are unreachable with no dryer.
- **Manual path is not a substitute for the controller's loop.** `manage_storage action=dry_batch` can dry without a persisted dryer using provisional capacity, but that is the agent doing the work in an interactive phase, not the standing Night rule; the controller still refuses without `state.dryer`.

## Findings

- `GDC-01` **Critical** - dryer fixed asset unreachable, so the controller's only Night effect is a no-op.
- `GDC-15` **Low** - fuel-rate/unit drift and duplicated litre constant in the dryer settlement.

Back to the [pack index](README.md).
