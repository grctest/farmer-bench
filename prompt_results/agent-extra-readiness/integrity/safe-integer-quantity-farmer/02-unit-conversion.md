# Stage 2 — Unit conversion

Question: trace t/cwt and kilogram conversions to confirm results are rounded to whole units before storage.

## What works

- `src/farmbench/core/units.ts` owns the canonical conversions: `shortTonsToKilograms`, `hundredweightsToKilograms`, `kilogramsToBushels`, `bushelsToKilograms`, `acresToHectares`, `litresToUsGallons`, with `toScaledInteger`/`fromScaledInteger` round-tripping through half-even rounding (source-verified; `lat.md/core-primitives.md#Units`).
- `GDD_FAHRENHEIT_PER_CELSIUS_DAY` is 1.8 and Fahrenheit conversion never adds 32.

## What is broken or missing

- The conversion helpers are safe, but not every caller stores their rounded result: `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` stores `candidate.quantity - take` where `take` can be fractional, so the *subtraction* path (not the conversion) reintroduces fractions (F1).

## Evidence

- Source-verified: `core/units.ts`; `storage-logistics.ts` lines 880–912.
