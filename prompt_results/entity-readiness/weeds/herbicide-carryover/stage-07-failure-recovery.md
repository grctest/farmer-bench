# Stage 7 — Failure modes and recovery — `herbicide-carryover`

Spray booking has specific gates (label, inventory, certification, threshold, resistance, changeover) that reject non-destructively. The same scouting-dependent threshold bypass noted for weed control applies here; carryover itself has no failure mode because it never gates a decision.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Label/PHI/REI/plant-back/buffer hard gates | source-verified | PASS | src/farmbench/tools/work-order-label-checks.ts:275-285 |
| Insufficient product inventory returns `QUEUED` with `enablingTool: order_input` | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1501-1513 |
| Operator certification/specialty requirements in `spray_field` description and gate | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:139 |
| Out-of-stage (oversized weed) mechanical pass rejected at activation | source-verified | PASS | src/farmbench/tools/registry-work-order-activation.ts:846-899 |
| `sprayThresholdBlock` passes without a scout record | source-verified | FINDING (Medium) | src/farmbench/tools/registry/field-work-resistance.ts:95-127 |
| Carryover has no refusal path (not a gate) | source-verified | FINDING (High) | grep: no `herbicideCarryover` in any planting/activation handler |
| Duplicate spray guarded by idempotency | source-verified | PASS | src/farmbench/runner/dispatcher.ts#invokeTool:805 |

## Full trace

- **Public tool/action + exact schema.** `spray_field`, `start_work_order`, `activate_work_order`, `scout_field`, `plant_field` — all admit required aliases via `REQUIRED_TOOL_ARGS` and fallback JSON.
- **Registration and availability predicate.** Single registration, M/A/E;`availableToolsForState` applies phase/domain gates only.
- **Handler.** `sprayThresholdBlock` (field-work-resistance.ts:91-171) → `createSprayWorkOrder` (registry-work-orders.ts:1337) → label checks and inventory gate; activation gate rejects unsuitable weed implements.
- **Engine mutation.** Rejections return unchanged state; no cash posted on a failed gate.
- **Scheduler/Night caller.** Proposed/queued orders surface with `activate_work_order`; scheduler completes them.
- **Persisted state and invariants.** Residue only written on successful completion; no rollback issue observed in source.
- **Observation/alert.** Rejection codes carry reasons and enabling tools; no carryover-specific rejection exists.
- **Ledger/NAV settlement.** No posting on failure; residue/yield effect only on success.
- **Exact source symbols.** work-order-label-checks.ts:275-285; registry-work-orders.ts:1501-1513; field-work.ts:139; registry-work-order-activation.ts:843-899; field-work-resistance.ts#sprayThresholdBlock:91; dispatcher.ts#invokeTool:805.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — spray guards are recoverable, but there is no carryover-driven failure mode and the scout gate is optional.
