# Unit conversion

**Scope:** trace t/cwt and kilogram conversions to confirm results are rounded to whole units before storage.

## Intent (lat.md)

- `lat.md/core-primitives.md#Units`: converters are the shared canonical table; `toScaledInteger` and its inverse "round-trip through safe integers with half-even rounding".
- `lat.md/core-primitives.md#Money and rounding`: physical quantities must pass `assertNonNegativeInteger`, which rejects unsafe or negative amounts.

## What the code does

| Conversion | Source | Return (P2, seed 1) | Stored after |
|---|---|---|---|
| cwt → kg | `units.ts:103` `hundredweightsToKilograms(1)` | `45.359237` (not safe int) | used by `lotQuantityKg` |
| short ton → kg | `units.ts:113` `shortTonsToKilograms(1)` | `907.18474` (not safe int) | used by `lotQuantityKg` |
| tonne → kg | `units.ts:123` `tonnesToKilograms(0.1)` | `100` (safe int incidentally) | used by `lotQuantityKg` |
| kg → cwt | `units.ts` `kilogramsToHundredweights(100)` | `2.2046226218487757` | graded lot quantity |
| lb → kg | `units.ts` `poundsToKilograms(3)` | `1.3607771100000001` | lb lot quantities |
| corn bu → kg | `units.ts:133` `bushelsToKilograms('corn',1)` | `25.40117272` | uses `Math.floor` in postharvest intake |
| `lotQuantityKg('cwt', 3)` | `postharvest.ts:230` | `136.077711` | kg accounting |
| `kgToLotUnit(100, 'cwt')` | `postharvest.ts:266` | `2.2046226218487757` | **stored as lot quantity** |

`toScaledInteger` (`src/farmbench/core/units.ts:185`) does round half-even via `assertSafeInteger`, but its only live callers are `compliance.ts:72` and `marketing-contracts.ts:1399`; it is not on the inventory write path. `fromScaledInteger` has no production caller outside the public barrel.

## Runtime evidence (seed 1)

- **P2:** the cwt/short-ton/lb/bushel converters return raw floating-point values; only whole-tonne input is integral.
- **P8b:** `process_harvest_lot` on a seed-1 1000 cwt potato lot (8000 kg/day line capacity) stores:
  - raw lot `L-CWT.quantity = 823.6301902520979` cwt,
  - graded lot `L-CWT-GRADED.quantity = 169.31501735798597` cwt.
  - `assertStateInvariants` **PASS** afterwards.
  The conversion path (`consumedUnits = kgToLotUnit(...)`, `keptUnits = kgToLotUnit(targetKeptKg, ...)`) never rounds; it writes the float straight into `gradedLot.quantity` and `rawLot.quantity` (`postharvest.ts:597,628,666,687`).

## What works

- Conversions are deterministic and pure; kg accounting is internally consistent.
- Unit counts (`bu`, `lot`, `bunch`, `stem`) remain integers in the invariant hub; `Math.floor(kilogramsToBushels(...))` at `postharvest.ts:289` keeps bushels whole.
- No negative quantity can be produced by these helpers alone (inputs are validated positive).

## What is broken or missing

1. **Converters do not round before storage.** `kgToLotUnit` is stored raw in `processHarvestLot`; `lotQuantityKg` feeds unrounded values into consumption. This directly violates the prompt's "rounded to whole units before storage" and the doc claim that physical quantities pass `assertNonNegativeInteger`. Evidence: `source-verified` `postharvest.ts:230,266,597,628,666,687`; `runtime-probed` P8b.
2. **No general unit-conversion tool exists.** An agent cannot ask the dispatcher to convert t/cwt/kg; it can only observe the unit already stored. Conversions happen implicitly on post-harvest/sale paths. This is acceptable for the lens but means an agent cannot pre-check a rounded quantity before committing.
3. **`toScaledInteger`/`fromScaledInteger` are half-wired.** They provide the safe-integer rounding the docs describe, but are used by two non-inventory modules only.

## Fix

- At the storage boundary, round in canonical mass units (e.g. `Math.round(lotQuantityKg(...))`) and convert back to the display unit with an explicit rounding rule, or store a canonical integer kilogram field and derive `cwt`/`short_ton`/`lb` for display. Minimum fix: in `processHarvestLot`, replace raw `kgToLotUnit(...)` outputs with an integer rounding helper and clamp to remaining mass.
- If fractional mass quantities are the intended contract, update `lat.md/core-primitives.md#Money and rounding` and the invariant hub comment (`isFractionalInventoryUnit`) so the documented guarantee matches behaviour, and amend this audit's prompt expectation accordingly.

## Status

- Evidence class: `lat.md` + `source-verified` + `runtime-probed` (P2, P8b)
- Outcome: **broken for the integer-quantity lens** (fractional stored after conversion).

