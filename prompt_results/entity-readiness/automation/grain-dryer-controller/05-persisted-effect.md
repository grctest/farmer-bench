# Stage 05 — Effect on persisted state

**Verdict: Partially functional (source-verified defect in fuel accounting).**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `grain_dryer_controller` effect branch is live | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (`case 'grain_dryer_controller'`) | source-verified |
| Dryer target = crop safe-storage max with `AUTO_DRYER_TARGET_MOISTURE_PCT = 15` fallback | `automation-effects.ts#AUTO_DRYER_TARGET_MOISTURE_PCT`, `grainMoistureBandsForCrop` | source-verified |
| Per-night bushel cap = `MAX_DRYER_BUSHELS_PER_CALL` (5,000) / 9h night window | `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL`, `#planDryerBatch`; `clock.ts#phaseWindow('night')` (21→6 = 9h) | source-verified |
| Fuel computed via `dryerBatchFuelGallons` and priced by `fuelDeliveryCostCents` | `automation-effects.ts#autoGrainDrying`, `drying.ts#dryerBatchFuelGallons`, `fuel-pricing.ts#fuelDeliveryCostCents` | source-verified |
| Effect mutates inventory moisture/quantity/value/grade, ledger, cash, drying batch queue | `automation-effects.ts#settleNightDriedLot`, `#autoGrainDrying` | source-verified |
| Wet-holding clock cleared when lot reaches safe moisture | `drying.ts#clearWetClockIfDry` called from `settleNightDriedLot` | source-verified |
| Heat-damage haircut applied from persisted air temperature | `drying.ts#dryingHeatDamageApplies`, `#heatDamageShare` | source-verified |
| Replay/idempotency via batch-derived ledger once key | `automation-effects.ts#autoGrainDrying` → `dryerBatchOnceKey` + `hasLedgerOnceKey` + `postOnceKeyedLedgerEntry` | source-verified |
| Metered tank burns down when present | `automation-effects.ts#autoGrainDrying` (`fuelGallonsAvailable`) | source-verified |

## Complete trace

- Handler chain: `runNightAutomations` → `executeAutomationAsset` →
  `applyAutomationEffect(state, 'grain_dryer_controller', clock)` →
  `autoGrainDrying(state, clock)`.
- Prereqs (all hard gates inside the effect):
  - `state.dryer === undefined` → `AUTOMATION_NO_DRYER` no-op (opening farm has
    no persisted dryer; agent must call `manage_storage action=set_drying_temp`
    to create the provisional persisted dryer).
  - `dryer.outOfService === true` or `conditionPct <= 0` →
    `AUTOMATION_DRYER_UNSERVICED` no-op.
  - No wet bushel lot → no notes and no wear.
  - `dryer.fuelGallonsAvailable` set and required fuel exceeds it →
    `AUTOMATION_NO_DRYER_FUEL` no-op.
  - cash < metered fuel cost → `AUTOMATION_NO_CASH` no-op.
- Batch plan: for each bushel lot with a numeric `moisturePct` above its target,
  `planDryerBatch(lot.quantity, lot.moisturePct, targetPct, dryer,
  remainingHours)`; a shared `budgetHours = min(9, 5000 / capacityBuPerHour)` is
  consumed across lots so N lots cannot exceed one Night's dryer capacity.
- Settlement: `settleNightDriedLot` runs `dryGrainLot` (dry-matter shrink),
  re-prices value at the lot's pre-dry unit price, applies
  `grainGradeAfterDrying`, and applies the bounded heat-damage haircut when the
  persisted air temperature exceeds the 60 °C (or 35 °C dry-bean) ceiling.
  Overflow bushels stay at original moisture and are merged with the dried
  fraction.
- Ledger: `Automated grain drying` debits `fuel_expense` and credits `cash`
  through `postOnceKeyedLedgerEntry` keyed on the batch ids; `finance.cashCents`
  is recomputed from the ledger.
- Persisted batch queue: `recordFinishedDryingBatch` adds a finished
  `DryingBatchState` per lot (`dryingBatchId(...)`, capped at
  `MAX_DRYING_BATCHES = 24`); the Night-authored batch is visible through the
  observation `infrastructure.dryingBatches` projection.
- Downstream reads of the persisted delta: `get_storage_status` /
  `preSaleStorageRiskView` (`moisturePct`, `wetHoldingHours`, mycotoxin index,
  next-day spoilage), and the lot's `valueCents` in NAV/inventory.

## Defect — `GDC-F1` (High): overflow-batch Night fuel is double-scaled down

`autoGrainDrying` recomputes fuel gallons instead of using `plan.fuelLitres`:

```
const removedPct =
  (lot.moisturePct - targetPct) * (plan.acceptedBu / lot.quantity);
const fuelGallons = dryerBatchFuelGallons(
  plan.acceptedBu, removedPct, DRYER_FUEL_GALLONS_PER_BU_PER_POINT);
```

`planDryerBatch` already returns fuel for the **accepted** bushels at the full
moisture removal (`acceptedBu × (moisture - target) × rate`). Scaling
`removedPct` again by `acceptedBu / lot.quantity` multiplies the burn by the
acceptance fraction a second time, so when a lot exceeds one Night's capacity
(the normal harvest-lot case: e.g. 7,000 bu lot, 4,500 bu accepted) the Night
path charges ~64 % of the fuel the manual `dry_batch` authority charges for the
same physical batch. This is economically exploitable (keep lots large) and
contradicts the "one metered fuel authority" intent.

- Positive regression: a 7,000 bu / 20 % corn lot with a 500 bu/h dryer → Night
  fuel == `dry_batch` fuel for the 4,500 accepted bushels.
- Negative regression: a 1,000 bu lot at 20 % (no overflow) → Night fuel both
  unchanged and equal to manual.

Also note: the `DryerState` object still falls back to
`PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` / `DRYER_FUEL_GALLONS_PER_BU_PER_POINT`
when `state.dryer` lacks those fields (the old D-F1 caveat). Because the effect
early-returns on `state.dryer === undefined` and `assertDryerAssetState`
requires finite positive capacity on a persisted dryer, that fallback is not
reachable as an active behaviour; and the fuel computation does not read
`dryer.fuelLitresPerBu` anyway. This is a unit-named dead fallback (Low note),
not a live defect.
