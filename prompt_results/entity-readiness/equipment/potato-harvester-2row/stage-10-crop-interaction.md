# Stage 10: Interaction with the crop and enterprise served

Entity: `potato_harvester_2row` (Potato harvester (2-row trailed)). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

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

- `potatoCureOutcome` (crop-quality.ts:123-190) and `potatoBlightQuality` (93-96) consume persisted stone/bruise/blight state at settlement; `stoneBruiseDockagePct` and `stoneDamageProbability` are applied in crop-completion.ts:1735-1740, 2447.
- `applyCropWorkOrderCompletion` books the graded lot; `storageCapacityAvailable` gates lot intake (crop-completion.ts:1544) but not the lift itself (HARV-02).
- `CROP_SCOPE_MISMATCH` enforces [potato] at activation (machine-capability.ts:392-430).

## Findings touching this stage

- HARV-01 [Medium] — Custom hire is generic `combine_harvest`, not a potato-lifting service (see `findings-and-fixes.md`).
- HARV-02 [Medium] — Storage capacity gates lot intake, not the lift itself (see `findings-and-fixes.md`).
