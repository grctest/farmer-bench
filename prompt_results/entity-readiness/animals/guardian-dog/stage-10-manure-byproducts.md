# Stage 10 - Byproducts and manure

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Manure | `guardian_dog.manureKgPerHeadPerDay = 0.5` (`src/farmbench/engine/calibrated-livestock.ts`), written by the daily tick | source-verified |
| Handling/storage | `src/farmbench/engine/manure-storage.ts`, `manure-application.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries` | source-verified |
| Invariants | `src/farmbench/engine/state/manure-invariants.ts` | source-verified |

## Findings

None new. Feed in / manure out stays consistent for a species with no product.
