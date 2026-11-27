# Stage 4: Treatment — IPM scout farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

`spray_field` then `activate_work_order`; inventory/rate units, applicator/WPS gates, label constraints, setup/coverage efficacy, under-dose resistance and rejection recovery.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `spray_field` (`field_work.ts:147`), `activate_work_order` (`tools/registry/scheduler.ts`) | source-verified |
| Provider schema / fallback | `spray_field` fallback includes rate/setup/operator/ticket/zone/uncleanOverride keys | source-verified |
| Dispatcher validation | `createSprayWorkOrder` validates crop_protection product per L, positive rate, setup bounds, tank mix ≤4 | source-verified |
| Handler | `sprayThresholdBlock` refuses stale/below-threshold scouting; `checkStandardSprayBlocks` refuses legal-mirror cuts | source-verified |
| Engine mutation | `applySprayWorkOrder` (`crop-operations.ts:965`) consumes inventory, writes residue/rate/REI/plant-back and efficacy via `sprayCoverageEfficacy` | source-verified |
| Scheduler / Night caller | `crop-completion.ts:2662` calls the completion; activation binds machine/operator or queues | source-verified |
| Persisted state / invariants | `assertStateInvariants` checks quantity; work-order status transitions gated | source-verified |
| Observation / alert | `QUEUED` returns `enablingTool:'activate_work_order'`; warnings include under-rate and streaky coverage | source-verified |
| Ledger / NAV / scoring | Inventory removed at completion; pest quality affects grade at harvest | source-verified |

## Positive path

A threshold-justified spray books inventory, activates with a certified/WPS operator and sets efficacy/resistance state at completion.

## Negative / guard path

`ENABLING_TOOL_REQUIRED`, `BELOW_ACTION_THRESHOLD`, `LABEL_VIOLATION`, `QUEUED` and certification failures are specific and non-destructive.

## Exact source citations

- `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`
- `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-40-3 (Medium):** the `sprayThresholdBlock` gate reads only the newest `field.scoutingHistory` entry (`field-work-resistance.ts:113-114`). A below-threshold record from one focus/pest blocks every pest decision on that field until a fresh scout arrives, even if a different pest has crossed its threshold; advice granularity is lost at the gate.
