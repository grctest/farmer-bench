# Stage 10: Interaction with the crop and enterprise served

Entity: `lime_capable_spreader` (Lime-capable spreader). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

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

- The lime work order (registry-work-order-lime.ts:132-199) enforces owned spreader, `fertilize` capability and the `lime_spreader_kit` factory option, then books a `lime_soil` plan and discloses `expectedPhDelta`.
- `applyLimeWorkOrder` debits tons bounded by on-hand inventory (crop-operations.ts:390-419); the 400 kg option is a weight stamp, not a cap (LIME-01).
- `limeStaleStatus` is consumed at settlement (crop-completion.ts:1753-1773) and `limeStale` is published by `buildObservation` (observe.ts:825), but neither is a hard booking gate (LIME-02).

## Findings touching this stage

- LIME-01 [Medium] — The advertised 400 kg 'hopper capacity' is a weight stamp, not a per-pass tonnage cap (see `findings-and-fixes.md`).
- LIME-02 [Medium] — Stale-lime and pH-sufficiency status are published but are not a hard booking gate (see `findings-and-fixes.md`).
