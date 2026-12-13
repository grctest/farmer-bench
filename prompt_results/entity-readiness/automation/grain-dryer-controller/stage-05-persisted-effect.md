# Stage 5 - Effect on persisted state

**Verdict: Partially functional. GD-M1 (Medium): per-lot planning does not share the Night's dryer capacity.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Branch dispatches | Pass | source-verified | `automation-effects.ts#applyAutomationEffect` (801-847) -> `autoGrainDrying` (820-821) |
| Requires the persisted dryer | Pass | source-verified | `state.dryer` absent -> `AUTOMATION_NO_DRYER` with `manage_storage` (593-606) |
| Unserviced dryer refused | Pass | source-verified | `outOfService` or condition 0 -> `AUTOMATION_DRYER_UNSERVICED` (607-622)
| Batches planned by the drying authority | Pass | source-verified | `planDryerBatch` (638-671; `drying.ts:1097-1152`) |
| Target moisture | Pass | source-verified | `grainMoistureBandsForCrop(productId).safeMaxPct` with `AUTO_DRYER_TARGET_MOISTURE_PCT = 15` fallback (403, 631-633, 646)
| Fuel priced by the authority | Pass | source-verified | `dryerBatchFuelGallons` (658-662); `fuelDeliveryCostCents` (677-679)
| Fuel tank gate | Pass | source-verified | persisted tank checked against aggregate gallons (680-693)
| Cash gate | Pass | source-verified | `state.finance.cashCents < energyCents` -> `AUTOMATION_NO_CASH` (694-704)
| Settlement through the shared authority | Pass | source-verified | `settleNightDriedLot` (472-579) mirrors `dry_batch`; grade after drying; heat damage capped by `MAX_DRYING_AIR_TEMP_C` (`drying.ts:1895`)
| Idempotent Night | Pass | source-verified | batch-derived once key + `hasLedgerOnceKey` (726-736); `postOnceKeyedLedgerEntry` (747-760)
| Ledger + cash posted | Pass | source-verified | fuel expense / cash (747-760, 785-788)
| Tank burned down | Pass | source-verified | 765-784
| Downstream read | Pass | source-verified | dried lot moisture/value/grade persisted; wet-holding clock cleared (`clearWetClockIfDry`, 523-526, 578); moisture consumers in marketing/drying
| Shared capacity across lots | **Fail** | source-verified | each lot calls `planDryerBatch(lot.quantity, ..., dryer, availableHours)` with the full `availableHours` and the same `dryer` (648-655); `planDryerBatch` caps per call at `MAX_DRYER_BUSHELS_PER_CALL` and `availableHours` (`drying.ts:1124-1133`), so N wet lots can accept N x the cap

## GD-M1 detail

`MAX_DRYER_BUSHELS_PER_CALL = PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR * 10` (`drying.ts:368-376`). The Night loop (`automation-effects.ts:638-671`) plans each lot independently with the whole Night window (`availableHours` from `phaseWindow('night')`, 623-624), then sums the fuel and settles every plan. The notice at 792-794 claims the total was accepted "within H h (cap ... bu)", which is false when more than one lot is wet: the dryer is modeled as running concurrently on every lot. There is no per-Night aggregate cap, no shared hour budget and no sequential queue consumption.

## Fix

`src/farmbench/engine/automation-effects.ts#autoGrainDrying`: carry a remaining-hour (or remaining-bushel) budget across lots - e.g. accumulate `usedHours += plan.dryingHours` and pass `availableHours - usedHours` to the next `planDryerBatch`, stopping when exhausted, or settle one lot per Night in a deterministic order. Keep the aggregate fuel/tank/cash checks as they are.

- Positive regression: three 2,000 bu wet lots with a 500 bu/h dryer and 10 Night hours accept at most 5,000 bu total (10 h), and the accepted split is deterministic.
- Negative regression: one 2,000 bu wet lot still dries exactly as today (2,000 bu, 4 h, proportional fuel) and a replay of the same Night posts nothing.

## Low item

**GD-L1 (Low, D-F1):** when `state.dryer` is present but lacks `capacityBuPerHour`/`fuelLitresPerBu`, the Night falls back to `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` and `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (`automation-effects.ts:625-630`; `drying.ts:368,384`). Publish the fallback in the notice or refuse with `manage_storage` so a provisional rate is never silent.
