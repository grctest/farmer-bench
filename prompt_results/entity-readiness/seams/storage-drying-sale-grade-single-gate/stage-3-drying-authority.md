# Stage 3 — Drying authority

## Scope

`dryGrainLot` charges dryer fuel and time once and writes a bounded moisture reduction.

## Trace (evidence class: source-verified)

| Element | Detail |
|---|---|
| Public tool | `manage_storage` (`action: dry` / `dry_batch`, plus `aerate`, `set_drying_temp`, `refuel_dryer`) — `src/farmbench/tools/registry/storage.ts:2593`; `estimate` is the read-only estimate path |
| Handler | `dryBatch` calls `dryGrainLot(lot, targetMoisturePct, rateCentsPerBu, dryingTempC, dryer.capacityBuPerHour)` (`storage.ts:1392`); the partial-capacity path calls the same engine helper (`storage.ts:1573`). Fuel is gated before acceptance (`NO_DRYER_FUEL`), and `MAX_DRYER_BUSHELS_PER_CALL` caps one call's accepted bushels. `automation-effects.ts:688,719` invoke the same engine helper from the automated dryer controller. |
| Engine mutation | `dryGrainLot` (`src/farmbench/engine/drying.ts:865`) calls `estimateDrying` (dry-matter-preserving shrink `output = qty × (100 − moisture)/(100 − target)`), writes bounded `moisturePct = targetMoisturePct`, reprices `quantity`/`valueCents`, regrades via `grainGradeAfterDrying` (`crop-quality.ts:2996`), clears the wet clock when dry, resets `storageLossPct`, moves the moisture copy and bumps `dryingFeePaidCents` by `estimate.dryingCostCents`. A no-op re-dry (already at target) has `moisturePointsRemoved = 0`, `dryingCostCents = 0`, and a `dryingHeatDamageApplies` guard blocks a second heat-damage haircut. |
| Night caller | No Night grade rewrite for a dried lot — `advanceStoredCropQuality` is the only Night writer and is re-based by the dry handler's `storedYearIndex/storedDay` reset (`storage.ts:1418`), so a dry pass does not undo the recovered grade. Dryer fuel/fee settlement is once-keyed by `dryerBatchOnceKey`/`dryerBatchFeeOnceKey` (`drying.ts`) on the bounded `dryingBatches` queue. |
| Observation | `manage_storage` returns `moisturePct`, `previousMoisturePct`, `outputQuantityBu`, `shrinkBushels`, `dryingCostCents`, `dryingHours`, `fuelGallons`, and the heat-damage outcome; `get_storage_status` reports the post-dry lot state and next enabling tool |
| Ledger effect | Cash drying fee (`dryingCostCents`) and metered fuel burn post to the ledger behind the once keys; the prepaid charge is stamped on the lot as `dryingFeePaidCents` so a later settlement can credit it (see F2) |
| Source symbols | `src/farmbench/engine/drying.ts#dryGrainLot`, `#estimateDrying`, `#dryerBatchFuelGallons`, `#dryerBatchOnceKey`, `#dryingHeatDamageApplies`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` |
| Evidence class | source-verified |

## Stage verdict

**Fully functional for the dry pass (source-verified); repeatable economics are partial (F2).** One engine authority charges fuel and fee once and writes a bounded moisture reduction; the already-paid credit is not consumed at every outlet. Not runtime-probed.

**Post-implementation status:** F2 is closed and verified — the prepaid `dryingFeePaidCents` credit is applied at the co-op/neighbour outlets through `wetLotSettlementAdjustment` and consumed pro rata by `consumeInventoryQuantity`. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
