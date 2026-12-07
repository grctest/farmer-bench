# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No bun test, check chain, model provider or lat CLI was run.

## What was verified

- `FORAGE_STORAGE` bands: barn 0.5%, field 4%, bag 1.5%, bunker 2.5% monthly; cost 0/0/2/1 cents per kg (`src/farmbench/engine/forage-constants.ts:7-12`).
- `advanceForageNight` is called from the Night labour pass (`src/farmbench/engine/labor-system.ts:502`).
- Mass loss, moisture multiplier, combustion roll and posting, and quality decay are implemented in `advanceForageNight` (`src/farmbench/engine/forage.ts:702-812`).
- `baleForage` refuses severe moisture and full storage, charges storage cost, and mints the lot (`:922-1024`, `:1078-1150`).
- `advanceStoredCropQuality` does not double-count quantity/value for `nightlySpoilageOwned` forage lots (`src/farmbench/engine/crop-quality.ts:1333-1365`).
- Winter feed shortfall purchases hay/silage (`src/farmbench/engine/forage.ts:660-676`).

## What was not verified

- No seeded run, so expected quality losses are computed from the source constants, not observed.
- `dailyWeather` coupling to windrow moisture was not traced line-by-line; the bale value path reads the persisted windrow moisture advanced by `advanceCuring` (`src/farmbench/engine/forage.ts:693-698`).
- No invariant sweep executed.

## Queries used

- `FORAGE_STORAGE|baleForage|advanceForageNight|advanceStoredCropQuality` under `src/farmbench`.
- `costCentsPerKg` under `src/farmbench`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Storage loss rates | source-verified | `src/farmbench/engine/forage-constants.ts:7-12` |
| Night spoilage live | source-verified | `src/farmbench/engine/labor-system.ts:502` |
| Combustion posts loss | source-verified | `src/farmbench/engine/forage.ts:743-781` |
| Quality roll vs daily loss | source-verified | `src/farmbench/engine/forage.ts:798-804` |
| Forage quantity owned by forage path | source-verified | `src/farmbench/engine/crop-quality.ts:1353-1362` |
