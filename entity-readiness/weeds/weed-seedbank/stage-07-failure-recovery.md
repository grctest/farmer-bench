# Stage 7 — Failure modes and recovery — `weed-seedbank`

Named guard paths are specific and non-destructive: out-of-stage/oversize mechanical work, non-row-crop hoeing, low pressure, insufficient inventory, blocked labels and duplicate calls all have codes and enabling tools. Some gates are evaluated at activation rather than creation, and the spray threshold gate is bypassable when no scouting record exists.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `HOE_NON_ROW_CROP` and `WEED_TOO_LARGE_FOR_MECHANICAL` explicit at activation | source-verified | PASS | src/farmbench/tools/registry-work-order-activation.ts:843-899 |
| `WEED_PRESSURE_BELOW_THRESHOLD` with `enablingTool: scout_field` | source-verified | PASS | src/farmbench/tools/registry-work-order-activation.ts:870-884 |
| Insufficient cash/inventory queues with `enablingTool` rather than posting | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1501-1513; src/farmbench/tools/registry.ts#maybeActivateCropWorkOrder |
| Blocked label returns `BLOCKING_LABEL_REASONS` subset | source-verified | PASS | src/farmbench/tools/work-order-label-checks.ts:275-285 |
| Duplicate application guarded by dispatcher idempotency and ledger memo dedupe | source-verified | PASS | src/farmbench/runner/dispatcher.ts#invokeTool:805; src/farmbench/engine/agronomy.ts:350-356 |
| `sprayThresholdBlock` passes when no scouting record exists | source-verified | FINDING (Medium) | src/farmbench/tools/registry/field-work-resistance.ts:95-127 |
| Completion-time disallowed branch may be unreachable behind activation gate | source-verified | PARTIAL | src/farmbench/engine/crop-operations.ts:1300-1316 |

## Full trace

- **Public tool/action + exact schema.** `start_work_order`, `activate_work_order`, `spray_field`, `scout_field` — schemas admit `operation`, `tool`/`implement_id`, `machineId`, `fieldId` (fallback JSON per-tool key sets).
- **Registration and availability predicate.** All M/A/E except `scout_field` (`*`); no hidden prerequisite. Phase locks report `lockedUntilPhase` (tools.md).
- **Handler.** Activation gate (registry-work-order-activation.ts:846-899) → specific codes; spray booking gate (field-work-resistance.ts:91-171) → `BELOW_ACTION_THRESHOLD`/`RESISTANCE_LIMIT`; inventory gate (registry-work-orders.ts:1501) → `QUEUED`.
- **Engine mutation.** Rejections return unchanged state; no cash is posted on a failed gate.
- **Scheduler/Night caller.** Proposed orders stay unrun until activation; `maybeActivateCropWorkOrder` annotates queued results with `activate_work_order`.
- **Persisted state and invariants.** Rejection results carry `enablingTool`; no state corruption observed in source.
- **Observation/alert.** Paused/proposed orders surface as alerts naming recovery tools; `weedControl` view names both enabling tools.
- **Ledger/NAV settlement.** Dedupe key is order id embedded in ledger memo (agronomy.ts:351-355), preventing double weed-pass charging.
- **Exact source symbols.** registry-work-order-activation.ts:843-899; field-work-resistance.ts#sprayThresholdBlock:91-171; registry-work-orders.ts:1501-1513; work-order-label-checks.ts:275-285; dispatcher.ts#invokeTool:805; agronomy.ts#weedCompletionCharges:342-366; crop-operations.ts:1300-1316.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS with the noted bypass.

## Stage verdict

**Partially functional** — guards are specific and recoverable, but the scouting-dependent spray gate can be skipped and the completion branch duplicates the activation gate.
