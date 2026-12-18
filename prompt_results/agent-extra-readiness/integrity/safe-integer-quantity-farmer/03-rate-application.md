# Stage 3 — Rate application: do per-acre rates produce non-negative integer quantities after rounding?

**Question.** When a per-acre rate is multiplied by acres, is the stored quantity a non-negative integer in the lot's unit?

## What works

- **Planting seed is whole-number by contract.** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` validates `seedUnits` as finite, positive and `Number.isSafeInteger` (lines 968-991, check at 977), and refuses with `VALIDATION_ERROR` and `reason: 'seedUnits must be a whole-number quantity'`. Seed draw-down from lots keeps cents integral and drops sub-epsilon remainders (`registry-work-order-planting.ts` 495-514 and 560-581).
- **Input orders are whole-number by contract.** `src/farmbench/engine/input-market.ts` (617-623) returns `VALIDATION_ERROR` unless quantity is a positive safe integer, and the delivery item's quantity is re-checked by the hub as a non-negative safe integer (`src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` 796-817).
- **Spray litres are rounded before settlement.** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` computes `Math.round(appliedRateLPerAcre * order.acres)` (line 910) and consumes whole litres.
- Fertilizer reservation and consumption use the *same* expression (`rateLbPerAcre * acres`): reservation at `src/farmbench/tools/registry-work-orders.ts` line 1762 and consumption at `src/farmbench/engine/crop-operations.ts` line 551, so they cannot disagree by a different formula.

## What is broken or missing

### M1 (Medium) — fertilizer, lime and transplant rates store fractional quantities

- `rateValue` is validated finite and positive but never integer (`registry-work-orders.ts` 1416-1466); `requestedQuantityLb = rateValue * acres` (1762) is fractional for most rate/acre pairs.
- `applyFertilizerWorkOrder` consumes `quantityLb = effectData.rateLbPerAcre * order.acres` (`crop-operations.ts` 551) through `consumeFertilizerInventory` (795-840), leaving fractional `lb` remainders (824-831).
- Lime consumes `tons = effectData.tonsPerAcre * order.acres` (`crop-operations.ts` 702, 716-738) from `t`-unit lots, leaving fractional tonnes.
- Transplant batches book `seedRate.quantity * field.acres` without the safe-integer check (`registry-work-order-planting.ts` 968-970, exemption at 977).
- None of these writes is guarded by `assertNonNegativeInteger`; the hub permits fractional mass (`invariants.ts` 1514-1521, 1641-1645). So the fractions persist rather than being rejected.

### Consequence for a season

A fractional `lb` fertilizer remainder is still sellable (lb is one of the three continuous sale units), but a fractional `t` lime or root-crop remainder is not (see H2 in [04-money-postings.md](04-money-postings.md) and [findings-and-fixes.md](findings-and-fixes.md)). Over several applications the remainders accumulate.

## Fix

1. Add one shared `applyRateToAcres(rate, acres, unit)` helper that returns the quantity in the lot's unit, validates non-negativity, and chooses exact integer arithmetic (largest remainder, as `allocateMoney` already does) or a documented continuous-unit grid.
2. Validate `rateLbPerAcre`/`tonsPerAcre` as scaled integers (for example thousandths of lb/ac) so `rate × acres` is exactly representable, and persist the scaled basis on the work order.
3. Call `assertNonNegativeInteger` for every discrete unit and a continuous-unit guard for mass/volume at the reservation and consumption seams in `registry-work-orders.ts` and `crop-operations.ts`.
