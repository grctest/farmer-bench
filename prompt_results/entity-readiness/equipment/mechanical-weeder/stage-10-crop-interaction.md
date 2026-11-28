# Stage 10: Interaction with the crop and enterprise served

Entity: `mechanical_weeder` (Mechanical weeder). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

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

- `applyFieldOperationCompletion` weed branch (crop-operations.ts:1282-1339) writes `weedSeedbank` via `mechanicalSeedbankAfter` and `sprayDamage` from `weedPassTimingOutcome`.
- No `herbicideUsesAvoided`/resistance field is written anywhere (WEED-01); activation gates at registry-work-order-activation.ts:846-899 are now live.
- `buildObservation` reports weed pressure; the next enabling tool for a clean field is `scout_field`.

## Findings touching this stage

- WEED-01 [Medium] — Mechanical weeding does not move a persisted herbicide-resistance state (see `findings-and-fixes.md`).
