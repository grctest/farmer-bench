# Rate application

**Scope:** do per-acre application rates produce non-negative integer quantities after rounding?

## Evidence

- `lat.md/crop-operations.md` describes `fertilise_field` (with optional zone scope) as a first-class whole-field verb.
- **P3 (runtime-probed, seed 1):** on F-001 (40 acres), `fertilise_field` with `rate_lb_ac: 12.345` and a 5000 lb fertilizer-n lot returns `QUEUED` and creates WO-001 with `effectData.rateLbPerAcre = 12.345` (not rounded).
- Applying WO-001 via `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:528`) computes `quantityLb = effectData.rateLbPerAcre * order.acres` (line 554) = `12.345 × 40 = 493.8` lb and deducts it through `consumeFertilizerInventory` (line 798), leaving **`4506.2 lb`** in lot L-FERT. `isSafeInteger(4506.2) === false`. `assertStateInvariants` still passes.
- **P9 (runtime-probed, seed 1):** `fertilise_field` with `rate_lb_ac: 100` on 40 acres (4000 lb) against a 100 lb lot is refused with `INSUFFICIENT_INVENTORY`; the lot stays at 100 lb. No negative quantity is produced.
- Schema note (P3): `fertilise_field` requires `rate_lb_ac` or `rateLbPerAc`; passing `rateLbPerAcre` returns `VALIDATION_ERROR`.

## What works

- Over-application is refused before any work order is created (`createFertilizerWorkOrder`, `src/farmbench/tools/registry-work-orders.ts:1407`, validates demand against reserved inventory).
- The reservation is stored and checked in the invariant hub (`operation/effectData.kind` coupling with fertilizer reservation bounded by inventory).
- Work-order application does not allow a negative stock: `consumeFertilizerInventory` throws if the remaining demand exceeds available lots.

## What is broken or missing

1. **Rates are never rounded.** `createFertilizerWorkOrder` stores a fractional `rateLbPerAcre` and computes an unrounded `requestedQuantityLb = rateValue * acres` (`registry-work-orders.ts:1811`). `applyFertilizerWorkOrder` repeats the multiplication without rounding and `consumeFertilizerInventory` subtracts a raw floating-point quantity. Result: fractional stored inventory and fractional kg/lb accounting. Evidence: `source-verified` `crop-operations.ts:554,798`; `runtime-probed` P3.
2. **Tool argument naming is inconsistent.** The tool accepts snake_case `rate_lb_ac` and camelCase `rateLbPerAc`, but not the persisted field name `rateLbPerAcre`, so an agent reading state and echoing the rate gets a validation error. Evidence: `runtime-probed` P3.
3. **No rounding contract is published for rates.** The docs/lens require whole-unit results; the code has no `Math.round`/`assertSafeInteger` at either the reservation or the consumption step.

## Fix

- Decide the rate granularity: either require an integer `rate_lb_ac` (`schema: { type: 'integer', minimum: 1 }`) or round once in `createFertilizerWorkOrder`:
  `const requestedQuantityLb = Math.round(rateValue * acres);` and store that rounded value so reservation and consumption use the same number.
- Round `quantityLb` in `applyFertilizerWorkOrder` (`crop-operations.ts:554`) and pass the integer into `consumeFertilizerInventory`.
- Add `rateLbPerAcre` to the tool's accepted aliases or emit only the canonical key from the schema.
- Assert the final remaining lot quantity is a non-negative safe integer before returning the new state.

## Status

- Evidence class: `source-verified` + `runtime-probed` (P3, P9)
- Outcome: **broken for the integer-quantity lens** (fractional stored); negative-overdraw guard works.

