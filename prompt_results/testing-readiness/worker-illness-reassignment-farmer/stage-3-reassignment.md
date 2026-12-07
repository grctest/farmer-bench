# Stage 3: Reassignment

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Delegate to qualified hand | `delegation.ts#delegateWorkOrder` (668-716) | source-verified | Guarded |
| Ill hand refused | `delegation.ts` (697-703) `OPERATOR_EXHAUSTED` | source-verified | Guarded |
| Order unchanged on refusal | early returns before mutation (679-716) | source-verified | Guarded |
| Auto-reassign notice | `scheduler/index.ts` (1290-1301) `WORK_ORDER_REASSIGNED` | source-verified | Guarded |
| No duplicate order | `delegateWorkOrder` replaces the same index (717-...) | source-verified | Guarded |
| Qualification check | `isQualified` callback (711-715) | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `delegate_work_order` (external-labor gated), `assign_task`.
- **Registration/availability**: `EXTERNAL_LABOR_GATED_TOOLS` includes `delegate_work_order`.
- **Handler**: `delegateWorkOrder` validates manager authority, order state, worker employment and availability.
- **Engine mutation**: writes the new `operatorId` on the existing order at the same index; no second order is created.
- **Scheduler/Night caller**: auto-dispatch prefers the delegated hand while free and qualified, and emits `WORK_ORDER_REASSIGNED` when the delegated operator is unavailable and another is assigned.
- **Persisted state/invariants**: the order's `operatorId` is the persisted binding.
- **Observation/alert**: `OPERATOR_EXHAUSTED` on refusal; `WORK_ORDER_REASSIGNED` on fallback.
- **Ledger/NAV**: delegated job cost is charged once (`delegatedJobCostCents`).
- **Source symbol file:line**: `src/farmbench/engine/delegation.ts:668-716`; `src/farmbench/engine/scheduler/index.ts:1290-1301`.
- **Evidence class**: source-verified.

An assignment to the ill worker returns `OPERATOR_EXHAUSTED` before any state change, so the order is not lost or duplicated; assigning it to another qualified worker updates the same order. Runtime not re-probed.
