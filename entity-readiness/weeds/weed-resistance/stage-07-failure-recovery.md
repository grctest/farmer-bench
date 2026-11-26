# Stage 7 — Failure modes and recovery — `weed-resistance`

Guard paths are specific and non-destructive: `RESISTANCE_LIMIT` (0.9) with `enablingTool: scout_field`, `BELOW_ACTION_THRESHOLD`, `HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL`, inventory `QUEUED`, label blocks and dispatcher idempotency. The scouting threshold gate is bypassable when no record exists, and the tank-mix conflict guard is absent.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `RESISTANCE_LIMIT` at ≥0.9 with enabling tool | source-verified | PASS | src/farmbench/tools/registry/field-work-resistance.ts:158-169 |
| Mechanical oversize/non-row rejection codes | source-verified | PASS | src/farmbench/tools/registry-work-order-activation.ts:846-899 |
| Insufficient inventory returns `QUEUED` | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1501-1513 |
| `TANK_MIX_INCOMPATIBLE` exists but never feeds resistance | source-verified | FINDING (High) | src/farmbench/tools/registry-work-orders.ts:1481-1491; grep `tankMixConflict` |
| `sprayThresholdBlock` passes with no scout | source-verified | FINDING (Medium) | src/farmbench/tools/registry/field-work-resistance.ts:95-127 |
| Duplicate call guarded by dispatcher idempotency | source-verified | PASS | src/farmbench/runner/dispatcher.ts#invokeTool:805 |

## Full trace

- **Public tool/action + exact schema.** `spray_field` with `tankMixIds`, `start_work_order`, `activate_work_order`, `scout_field`; all key sets present in fallback JSON / `REQUIRED_TOOL_ARGS`.
- **Registration and availability predicate.** Single, provider-visible, M/A/E; phase locks report `lockedUntilPhase`.
- **Handler.** `sprayThresholdBlock` (field-work-resistance.ts:91-171) → `createSprayWorkOrder` (registry-work-orders.ts:1337); activation gate (registry-work-order-activation.ts:843-899).
- **Engine mutation.** Rejections return unchanged state; no cash posted.
- **Scheduler/Night caller.** Proposed/queued orders surface with `activate_work_order`.
- **Persisted state and invariants.** No corruption path observed; resistance derived read-only.
- **Observation/alert.** Rejections carry specific codes and enabling tools; no proactive resistance alert.
- **Ledger/NAV settlement.** No posting on failure.
- **Exact source symbols.** field-work-resistance.ts#sprayThresholdBlock:91, :158-169; registry-work-orders.ts:1481-1491, :1501-1513; registry-work-order-activation.ts:843-899; dispatcher.ts#invokeTool:805.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — most guards are recoverable, but the tank-mix conflict increment is unenforced and the scout gate is optional.
