# Stage 10: Interaction with the crop and enterprise served

Entity: `row_hoe` (Row hoe). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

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

- `weedToolForOrder` selects the hoe and `weedToolDecision` (crop-operations.ts:1286-1289) guards crop/stage; `weedPassTimingOutcome` applies row-spacing, canopy and skill penalties at settlement (crop-operations.ts:1298-1337).
- `HOE_NON_ROW_CROP` is now refused at activation (registry-work-order-activation.ts:858-868); closed canopy/tight rows remain post-hoc (HOE-01).

## Findings touching this stage

- HOE-01 [Medium] — Misaligned rows and closed canopy are penalised at settlement, not refused at activation (see `findings-and-fixes.md`).
