# Stage 4 — Construction work enabled (`skid_loader_forks`)

**Stage verdict: Partially functional (source-verified; FRK-01).**

| Gate | Evidence |
|---|---|
| Tools | `start_work_order` (`operation: 'construct'`, `structureId`), `activate_work_order`. |
| Schema | **Gap:** handler reads `requiredAttachmentId`/`attachmentKind` (`registry-work-orders.ts:320-332`) but `input-schema-fallbacks.json` `tools.start_work_order` omits them; `registry/scheduler.ts:302-323` has no hand-written schema; `tool-validation.ts:54-71` enforces closure. FRK-01. |
| Availability | `construct` in `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:32`), specialty `machine_operator` (`scheduler/index.ts:252`). |
| Handler/execution | Fixed gain 10 from `CONSTRUCT_CONDITION_GAIN_PCT`, caller gain ignored (`registry-work-orders.ts:304-333`); activation revalidates (`scheduler/index.ts:894-899`). |
| Engine mutation | Completion → `applyFieldOperationCompletion` (`scheduler/index.ts:2119-2158`) → `applyStructureConstruction` (`crop-operations.ts:1211-1219`) updates structure condition/resale and stamps `lastConstructWorkOrderId`, `constructReady`, machine and day; idempotent on that id (`infrastructure-assets.ts:940-1008,968-979`). |
| Scheduler/Night | Live dispatch path; no Night-only caller needed. |
| State/invariants | Work-order machine/operator binding (`invariants.ts:709-712`); structure condition bounded. |
| Observation/alert | Mismatch → `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine`/`buy_machine`. |
| Ledger/NAV | No cash in construction helper (`:561`); structure value flows to scoring. |
| Symbols | `infrastructure-assets.ts:89,940-1008`; `machine-capability.ts:347-386`; `crop-operations.ts:1211-1219`. |

**Evidence matrix:** structure condition +10 and idempotence — source-verified; non-construct job refused — source-verified; fork-specific refusal — engine-enforced but unreachable from a native call (FRK-01).

**Finding FRK-01 (High):** add all four attachment selector keys to `input-schema-fallbacks.json` and a `schemaWithExtraArgs` hand-written schema in `registry/scheduler.ts:302-323`; refresh API manifest. **Regressions:** positive — fork-scoped job accepts only forks and applies +10 once; negative — blade-bound order → `IMPLEMENT_INCOMPATIBLE` with no condition change.
