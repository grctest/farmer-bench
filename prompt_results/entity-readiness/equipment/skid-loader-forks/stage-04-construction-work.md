# Stage 4 - Construction work enabled

Verdict: **Fail** (source-verified). The structure condition gain works idempotently,
but forks suitability/overload is never enforced on dispatch, any machine can run
construct, and the gain is not priced by work performed.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Construct order creation | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (requires structure/asset id) | source-verified | Pass |
| Completion applies +10 | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` -> `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#CONSTRUCT_CONDITION_GAIN_PCT` | source-verified | Pass |
| Idempotent per order | `lastConstructWorkOrderId` guard | source-verified | Pass |
| Caller gain ignored | published gain stamped; differing caller value echoed | source-verified | Pass |
| Forks `lift`/`carry` suitability enforced | loader gate at `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` runs only when `constructEffect?.subTask !== undefined` (line 440); `subTask` has no writer (`src/farmbench/engine/scheduler/work-orders.ts:365`) | source-verified | **Fail** |
| Overload enforced | `actualLoadT` persisted only if supplied (`work-orders.ts:652`); no caller supplies it | source-verified | **Fail** |
| Bound machine construct-capable | `fleetCaps` from the whole catalog (lines ~365-375) | source-verified | **Fail** |
| Required attachment mismatch refused | `IMPLEMENT_INCOMPATIBLE` + `configure_machine` | source-verified | Pass |
| Gain proportional to acres/hours | `applyStructureConstruction` reads no work quantity; `acres` any value in `(0, field.acres]` | source-verified | **Fail** |

## Trace

`start_work_order` -> `createOperationWorkOrder` -> activation ->
`resolveMachineBinding` -> `machineCapabilityVerdict` -> scheduler progress ->
completion -> `applyStructureConstruction` -> structure stamps ->
`sell_structure` cashes the quote. Invariants run on post-invoke state in
`src/farmbench/runner/dispatcher.ts`.

## Findings

- `EQ-C1` (Critical), `EQ-H1` (High), `EQ-H2` (High). See
  [findings-and-fixes.md](findings-and-fixes.md).
