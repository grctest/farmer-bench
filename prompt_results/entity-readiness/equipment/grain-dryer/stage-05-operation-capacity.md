# Stage 5 - Operation and capacity

Verdict: **Fully functional** (source-verified).

## Claim under test

A batch turns wet bushels and points removed into integer hours, gallons and cents without minting grain. `planDryerBatch`, `dryerBatchHours`, `dryerBatchFuelGallons` and `dryingCostCents` agree arithmetically; 500 bu/h throttles throughput; the controller runs the same math; work orders bind operator hours and fuel inventory; a batch is idempotent; an interrupted batch rolls back moisture and fuel honestly.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Plan | `drying.ts#planDryerBatch` 1097-1190: `effectiveHours = min(availableHours, MAX_DRYER_BUSHELS_PER_CALL / capacity)`; `acceptedBu = min(quantity, capacity * effectiveHours)`; `dryingHours = acceptedBu / capacity`; `fuelLitres = acceptedBu * points * fuelLitresPerBu` | source-verified |
| Hours | `#dryerBatchHours` 977-995 = quantity / capacity, throws on non-positive capacity | source-verified |
| Gallons | `#dryerBatchFuelGallons` 1017-1035 = quantity * points * rate | source-verified |
| Cost | `#dryingCostCents` 387-399 = round(wetBushels * rateCentsPerBu), safe-integer checked | source-verified |
| Shrink | `estimateDrying` 455-520 and `dryGrainLot` conserve dry matter: `output = qty*(100-m)/(100-target)` | source-verified |
| Controller | `automation-effects.ts#autoGrainDrying` 590-790 uses the same `planDryerBatch`/`dryerBatchFuelGallons` and engine cap | source-verified |
| Fuel inventory | `NO_DRYER_FUEL` when `fuelGallonsAvailable` is short, with refuel enabling action (`storage.ts` 1355-1370); tank burned down after a batch | source-verified |
| Idempotency | `dryerBatchOnceKey(batchId)` once-keys the fee and fuel ledger lines; replay returns `{replayed: true}` | source-verified |
| Partial batch | Over-capacity dries only accepted bushels and merges the overflow at its original moisture (storage.ts 1478-1700) | source-verified |
| Rollback | Fuel/cash checks precede the inventory and ledger writes; a refusal returns the original `state` | source-verified |

## Notes

- `dryGrainLot` applies the heat stamp only for dry beans, but both tool and Night paths apply the crop-aware heat share to every crop afterwards, so no crop escapes the haircut.
- State quantities are rounded to whole bushels after drying, with value re-priced on the pre-dry unit price.
