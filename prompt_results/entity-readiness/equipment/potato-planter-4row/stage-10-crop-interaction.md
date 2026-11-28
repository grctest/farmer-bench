# Stage 10: Interaction with the crop and enterprise served

Entity: `potato_planter_4row` (Potato planter (4-row)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | source-only | source-verified |
| Effective | Partial | source-verified |
| Observable/recoverable | Partial | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |

## Complete trace

- `applyCropWorkOrderCompletion` books seed-piece population from catalog/data/crops/potato.json:33-43 (2200 lb/ac, `typical_final_stand_fraction: null`) through `seed-populations.ts`; no 0.955 corn stand factor applies.
- `planterSeedErrorPct` / `applyCalibrationConsequences` move population error (machinery-system.ts:1020-1070); `potatoBlightQuality` (crop-quality.ts:93-96) and the 200 lb/ac N reference grade the persisted stand.
- `CROP_SCOPE_MISMATCH` enforces [potato] at activation (machine-capability.ts:589-618).

## Findings touching this stage

- PLANTER-01 [Low] — Published order rate is catalog ac/h; condition scaling is applied later by the scheduler (see `findings-and-fixes.md`).
