# Stage 4 — Construction work enabled (`skid_loader_blade`)

**Stage verdict: Partially functional (source-verified; BLF-01).**

| Gate | Evidence |
|---|---|
| Tools | `start_work_order` (`operation: 'construct'`, `structureId`, optional attachment selector), `activate_work_order`. |
| Schema | **Gap:** handler reads `requiredAttachmentId`/`attachmentKind` (`registry-work-orders.ts:320-332`) but the generated closed schema key list for `start_work_order` (`input-schema-fallbacks.json`) omits both; validator rejects unknown keys (`tool-validation.ts:54-71`). BLF-01. |
| Availability | `construct` in `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:32`) with `machine_operator` specialty (`scheduler/index.ts:252`). |
| Handler/execution | Fixed 10-point gain stamped (`CONSTRUCT_CONDITION_GAIN_PCT`), caller `conditionGain` ignored (`registry-work-orders.ts:304-333`); activation re-validates with `machineCapabilityVerdict` (`scheduler/index.ts:894-899`). |
| Engine mutation | Completion → `applyFieldOperationCompletion` (`scheduler/index.ts:2119-2158`) → `applyStructureConstruction` (`crop-operations.ts:1211-1219`) raises structure condition by 10, recomputes resale, stamps `lastConstructWorkOrderId`/`constructReady`/machine/day; idempotent on the work-order id (`infrastructure-assets.ts:940-1008,968-979`). |
| Scheduler/Night | Live dispatch path; no separate Night effect for private structure completion. |
| State/invariants | Work orders require machine + operator (`invariants.ts:709-712`); structure condition bounded 0..100. |
| Observation/alert | Mismatch returns `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine`/`buy_machine`. |
| Ledger/NAV | No cash in `applyStructureConstruction` (`:561`); structure resale/condition scored via `scoring.ts#environmentalQualityBreakdown`. |
| Symbols | `infrastructure-assets.ts:89,940-1008`; `machine-capability.ts:347-386`; `crop-operations.ts:1211-1219`. |

**Evidence matrix:** live condition change +10 — source-verified; idempotence on `lastConstructWorkOrderId` — source-verified; non-construct job refused — source-verified (`machine-capability.ts:326-332,557-568`); attachment-specific refusal — engine-enforced but **not expressible through the public schema** (BLF-01).

**Finding BLF-01 (High):** add the four attachment selector keys to `input-schema-fallbacks.json` `tools.start_work_order` and a hand-written `schemaWithExtraArgs` schema in `registry/scheduler.ts:302-323`; refresh the API manifest. **Regressions:** positive — blade-scoped job accepts only the blade and applies +10 condition once; negative — bucket-bound order returns `IMPLEMENT_INCOMPATIBLE` and leaves structure unchanged.
