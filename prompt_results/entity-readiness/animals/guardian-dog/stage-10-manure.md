# Stage 10 — Byproducts and manure

**Verdict:** Fully functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Catalog rate | `daily_manure_kg_per_head: 0.5` | `catalog/data/animals/animals.json` | source-verified |
| Tick accrual | `manureKgPerHead = animal.daily_manure_kg_per_head / 4` = 0.125/phase = 0.5/day | `engine/livestock-tick.ts` (~1665) | source-verified |
| Calibrated baseline | `SPECIES_LIFECYCLE_BASELINES.guardian_dog.manureKgPerHeadPerDay = 0.5`, mapped by `calibratedSpecies` | `engine/calibrated-livestock.ts`; `engine/manure-storage.ts` (~309) | source-verified, committed-artifact |
| Storage readout | `dailyManureKg` uses the calibrated baseline (dog 0.5, not beef 25) | `engine/manure-storage.ts#dailyManureKg` | source-verified, committed-artifact |
| Persisted | `herd.manureKg`; `assertLivestock` rejects negative/non-finite `manureKg` | `state/invariants-livestock.ts#assertLivestock` | source-verified |
| Nutrient cycle | Manure units flow through `manure-storage` / nutrient application paths like other herd manure; no dog exclusion | `engine/manure-storage.ts` | source-verified |
| Handling charge | `MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1` posted at Night for accrued manure | `engine/livestock-constants.ts`; `livestock-tick.ts` | source-verified |
| Mass balance | Feed in 0.5 kg/day → manure out 0.5 kg/day; no product branch | combined sources | source-verified |

## Trace

Night tick → `updateLivestock` adds `manureKg += head × 0.125` (four phases →
0.5 kg/head/day) → `herd.manureKg` persisted → `manure-storage` readouts use the
dog baseline (not the 25 kg/day beef fallback) → nutrient-application paths consume
it under the same rules as other manure. `assertLivestock` throws on negative or
non-finite `manureKg` (duplicated/unbounded manure is not possible via the single
per-herd accumulator).

## Gaps

- No once-only credit regression was executed (no runtime probe); source shows the
  shared `manure-storage` paths with once-keyed ledger handling.
- No species-specific exclusion is needed; none exists.
