# Stage 2 - Apiary siting and housing: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Colony cap | `apiary.json`: `max_colonies: 30` | source-verified |
| Drift exposure | `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` live from `bees.ts` (prompt note resolved) | source-verified |
| Site constraints | `HIVE_SITE_CONSTRAINTS` (`apiary-quality.ts:655`) | source-verified |
| Bloom adjacency | `apiaryBloomActive` and the near-bloom 1.15 multiplier consumed by foraging/nectar updates | source-verified (constant use) |
| Move stress | `hiveMoveStress` (-3 unplanned, -1 daylight) in the hive-move path (`registry-apiary-upkeep.ts`) | source-verified |

## Findings

None new. Siting risk is not purely advisory: drift exposure reaches colony health from persisted placement.
