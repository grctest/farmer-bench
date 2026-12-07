# Stage 3 - Ration and nutrition

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| No ration table | `SPECIES_RATIONS` has no `guardian_dog` entry (`src/farmbench/engine/livestock-ration.ts`) - by design | source-verified |
| No growth curve | `SPECIES_GROWTH_CURVES` has no `guardian_dog` entry (`src/farmbench/engine/livestock-growth.ts`) - by design | source-verified |
| Feed path safety | The tick's generic feed path handles a species with no ration card without crashing (it falls back to catalog feed rates); the dog's catalog feed/water rates are read by the generic herd tick | source-verified (no ration-specific minting path found) |
| Manure | `SPECIES_LIFECYCLE_BASELINES.guardian_dog.manureKgPerHeadPerDay = 0.5`, consumed by the manure seam | source-verified |

## Findings

None new. Feeding a species without a ration table does not mint feed or crash; it simply has no ration-completeness multiplier.
