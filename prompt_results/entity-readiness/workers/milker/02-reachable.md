# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Skill floor at assignment | `setWorkerSpecialty` refuses below `minSkill` (`workforce.ts:1002`) | source-verified |
| Missing specialty blocks parlour op | `operatorQualifiedForOperation` requires `SPECIALTY_FOR_OPERATION[operation]` (`scheduler/index.ts:327-345`) | source-verified |
| Fatigue on the underlying worker | `updateWorkerDay` (`src/farmbench/engine/labor.ts:171-191`) | source-verified |

## Trace

- Tool: milking work order / collect
- Handler: scheduler
- Symbols: `operatorQualifiedForOperation`
- Class: source-verified

## Assessment

Pass.
