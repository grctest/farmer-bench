# Stage 10 - Byproducts and manure

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Accrual | `manureKgPerHead: animal.daily_manure_kg_per_head / 4` per tick (`src/farmbench/engine/livestock-tick.ts`, `updateLivestock` call), so 0.025 kg/head/day over four ticks | source-verified |
| Handling cost | `MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1`, posted at Night from the constant, never from tool arguments (`src/farmbench/engine/livestock-constants.ts`) | source-verified |
| Storage | `src/farmbench/engine/manure-storage.ts` moves `herd.manureKg` into facilities (`moveHerdManureToStorage` and the manure tool group `src/farmbench/tools/registry/manure.ts#manureToolEntries`) | source-verified |
| Application | `src/farmbench/engine/manure-application.ts` + nutrient accounting (`nutrient-herd-detail` design in `lat.md/nutrient-herd-detail.md`) apply nutrient content with setbacks/capacity | source-verified |
| Bedding vs manure | Bedding state is `herd.care.lastBedding*` (care seam), manure is `herd.manureKg`; stale bedding is a welfare flag, not a manure conversion | source-verified |

## Trace

Night tick -> `manureKg += per-head rate` -> handling wage posted -> `manage_manure`/storage tool moves kilograms into a store or applies to land -> nutrient credit -> invariant checks in `src/farmbench/engine/state/manure-invariants.ts`.

## Findings

None new. Persistence across a phase boundary is a state field on the herd and in storage, checked by manure invariants.
