# Stage 3 — Drying

Dryer throughput, batch sizing, fuel and moisture discounts must constrain the batch decision.

## Intended behavior

`lat.md/crop-operations#Hauling and storage` describes dryer capacity, batch fuel and wet-grain discounts; `src/farmbench/engine/drying.ts` implements shrink/regrade/cost.

## What works now (source-verified)

- `planDryerBatch` capacity gate, `dryGrainLot` shrink + `grainGradeAfterDrying` regrade and ledger cost posting remain live (`src/farmbench/engine/drying.ts`, `src/farmbench/tools/registry/storage.ts:394-590`). **F-01 working.**
- Fallback schema keys for `manage_storage` remain in `src/farmbench/tools/input-schema-fallbacks.ts`.

## What is broken or missing now

- **D-04:** `fuelGallons` is reported with `fuelGallonsSource: 'generic_provisional_dryer_baseline'` (`storage.ts:1004-1005`); `dryerBatchFuelGallons` has no live debit path (grep-verified). Only a flat rate reaches the ledger.
- **D-09:** `targetMoisturePct` still defaults to 15 (`storage.ts:412-413`) while the `estimate` action uses `profileSafeMoisture?.min` (`storage.ts:1001`), so soybeans dried with defaults stop above safe storage.
- **D-10:** starter 1,000 bu bin (`src/farmbench/engine/scenario.ts#buildStartingState`) cannot hold a 40-acre harvest; `move` returns `UNSAFE_STORAGE` (source-verified).

## Exact fixes

1. Debit diesel/post a balanced fuel ledger pair and gate on `INSUFFICIENT_FUEL` (D-04).
2. Default `targetMoisturePct` to the lot's grain-handling safe minimum in both `dry_batch` and `estimate` (D-09).
3. Return an explicit overflow-haul hint or allow partial moves (D-10).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
