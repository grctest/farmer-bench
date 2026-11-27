# Stage 2 — Unit conversion

## Question

Are t/cwt and kilogram conversions rounded to whole units before storage?

## Intended contract

`lat.md/core-primitives.md#Units:25-32`: conversions use exact factors and scaled-integer rounding.

## Evidence

- **Source-verified:** `src/farmbench/core/units.ts#tonnesToKilograms:123`, `#shortTonsToKilograms:113`, `#hundredweightsToKilograms:103` return raw floating-point kg; `#toScaledInteger:185-195` rounds half-even and asserts a safe integer. `src/farmbench/engine/postharvest.ts#lotQuantityKg:184-216` returns fractional kg for `lb/cwt/t/bu` lots; `#kgToLotUnit:219-246` rounds back to whole native units before storage (`:224,229-237`). `lotQuantityKg`/`kgToLotUnit` are live inside `postharvest.ts:421,440,457` (no external callers).
- **Runtime-probed:** `tonnesToKilograms(1)=1000`, `shortTonsToKilograms(1)=907.18474`, `hundredweightsToKilograms(1)=45.359237`; sample `[tonnesToKilograms(2), shortTonsToKilograms(3), hundredweightsToKilograms(7)]` were not all integers. Stored opening lot quantities were all safe integers.
- **Source-verified gap:** fractional intermediates are fine where followed by `kgToLotUnit` rounding, but `postharvest.processedKg` stores the fractional `consumedKg`/`keptKg` derived values (`postharvest.ts:438,455,547`) and that field is only finiteness-checked (F2).

## Verdict

**Storage path rounds; a derived quantity field does not.** Finding F2 in [findings-and-fixes.md](findings-and-fixes.md).
