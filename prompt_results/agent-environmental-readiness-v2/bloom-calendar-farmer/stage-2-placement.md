# Stage 2 — Placement

Does placing hives beside anthesis crops raise the nectar baseline?

Verdict: **Functional but coarse.** The placement multiplier is real and reaches nectar flow, but the "bloom" decision is crop-identity only. Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `manage_bees` place action; sites `yard`/`near_bloom`/`spray_adjacent` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:121`). |
| Registration/availability | Reachable | Routed via `manage_bees` in `src/farmbench/tools/livestock/registry-livestock-bees.ts:261`. |
| Handler | Live | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:177-203` resolves bloom field, geography and placement factor. |
| Engine mutation | Live | `placementFactor` persisted on the apiary seam and read in `src/farmbench/engine/bees.ts:1161`, multiplied into nectar flow at `:1218`. |
| Scheduler/Night caller | Live | `createApiarySystem` nightly (`src/farmbench/engine/bees.ts:971`). |
| Persisted state/invariants | Live | Placement/seam persisted (`upsertApiarySeam`, `registry-livestock-bees-actions.ts:219`). |
| Observation/alert | Live | Placement shown in `src/farmbench/engine/observe-views.ts:2756`. |
| Ledger/NAV | Indirect | Hive value and honey output feed colony value (`src/farmbench/engine/bees.ts:1448-1454`). |

## Per-stage trace

- `apiaryPlacementFactor(site, near_bloom_placement_factor)` is the single authority (`src/farmbench/engine/bees.ts:170-178`): `near_bloom` returns the catalog factor (`apiary.json:28`, `1.15`), everything else returns 1. Fallback `DEFAULT_NEAR_BLOOM_PLACEMENT_FACTOR = 1.15` (`:167`).
- The placement factor is also blended with `geographyForageFactor` from `src/farmbench/engine/apiary-quality.ts:552` at the tool boundary (`registry-livestock-bees-actions.ts:188-203`).
- `bloomBonusForField` (`src/farmbench/engine/apiary-quality.ts:850-894`) then supplies the field-level `nectarMultiplier` used in the nightly flow (`src/farmbench/engine/bees.ts:1170-1190`).

## Gaps

- `bloomField` is true merely when the field's crop id is in `BLOOM_CROPS` (`registry-livestock-bees-actions.ts:179-183`); it does not check the live stand stage. A hive can be placed "near bloom" beside a vegetative or harvested field and still receive the geography credit. See [findings F33-03](findings-and-fixes.md).
- Placement bonus is a constant 1.15 regardless of distance to the bloom (caller-supplied distance args are echoed as ignored, `registry-livestock-bees-actions.ts:189-194`).
