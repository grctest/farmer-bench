# Stage 2 - Unit conversion

Trace t/cwt and kilogram conversions to confirm results are rounded to whole units before storage.

## What works

- `core/units.ts#toScaledInteger` rounds half-even and then asserts a safe integer (`units.ts:191-195`), and `fromScaledInteger` asserts its input (`:204-205`). `bushelsToKilograms`, `hundredweightsToKilograms`, `shortTonsToKilograms`, `tonnesToKilograms` and `kilogramsToBushels` are pure conversions used with explicit rounding where they feed state.
- `postharvest.ts#kgToLotUnit` floors the bushel and flower conversions (`postharvest.ts:270-279`), acknowledging that a bushel conversion is not exact.
- Marketing forward delivery rounds through `toScaledInteger` before storing a quantity (`marketing-contracts.ts:1240`).

## What is broken

- `S-01` (High): for `lb`, `cwt`, `t` and `tonne` lots, `kgToLotUnit` returns an **unrounded** float (`postharvest.ts:258-269`: `kilogramsToPounds`, `kilogramsToHundredweights`, ...), and `processHarvestLot` stores it directly as the graded lot quantity (`postharvest.ts:584`) and as the raw-lot remainder (`postharvest.ts:604`). The same happens for `kg` lots because `keptUnits = kgToLotUnit(consumedKg * (1 - trimLossPct), ...)` and every non-flower profile has a non-zero trim loss (`POSTHARVEST_LINES`, `postharvest.ts:45-101`, e.g. `wash_pack` 0.03). The hub scans `inventory.<id>.quantity` as a safe integer (`invariants.ts:1459-1462,1519-1525`), so the dispatcher rejects the `process_harvest_lot` tool call (`crop-animal-expansion.ts:113`) with `VALIDATION_ERROR`/`INVARIANT_VIOLATION` for typical inputs (e.g. 100 lb → 97.00000000000001 lb). The action is reachable and legal but cannot commit.
- `S-05` (Low): `lotQuantityKg` returns `quantity` unchanged for `unit === 'kg'` (`postharvest.ts:221-222`) without requiring an integer, so a fractional kg lot passes the converter and only fails later at the hub.

## Exact fix

Round at the storage boundary: floor (or round half-even) `keptUnits`, `consumedUnits` and the raw remainder to integers in the lot's own unit, and recompute `keptKg` from the rounded units as the code already does. Better, make `kgToLotUnit` return integers for every unit (floor like the bushel branch), and assert `assertNonNegativeInteger` on every value written to `InventoryLotState.quantity`.

## Verdict

Broken: conversion results are not rounded before storage for mass units.
