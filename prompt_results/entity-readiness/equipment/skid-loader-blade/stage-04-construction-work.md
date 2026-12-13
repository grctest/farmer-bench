# Stage 4 - Construction work enabled

Verdict: **Fail** (source-verified). Structure construction does apply the published
10-point gain idempotently, but the blade's `grade` suitability is never checked on
a dispatched order, any owned machine can run the construct order, and the gain is
not priced by acres/hours - the exploitable mint.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Construct order creation | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` requires `structureId` or `assetId` | source-verified | Pass |
| Completion applies +10 condition | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` -> `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#CONSTRUCT_CONDITION_GAIN_PCT` | source-verified | Pass |
| Idempotent per order id | `lastConstructWorkOrderId === input.workOrderId` no-op | source-verified | Pass |
| Caller gain ignored | `createOperationWorkOrder` stamps the published gain and echoes a differing caller value | source-verified | Pass |
| Blade `grade` suitability enforced on dispatch | gate at `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` runs only when `constructEffect?.subTask !== undefined` (line 440); no tool ever stamps `subTask` (`work-orders.ts:365` has no writer) | source-verified | **Fail** |
| Overload/actual load enforced | `CreateWorkOrderInput.actualLoadT` (`work-orders.ts:652`) is never supplied by a `createWorkOrder` caller | source-verified | **Fail** |
| Bound machine construct-capable | `fleetCaps` loops the whole catalog (lines ~365-375), so any machine passes | source-verified | **Fail** |
| Required attachment mismatch refused | `requiredAttachmentId` branch -> `IMPLEMENT_INCOMPATIBLE` with `configure_machine` | source-verified | Pass |
| Gain proportional to work | `applyStructureConstruction` reads no acres/hours; `acres` is caller-bounded only by `(0, field.acres]` | source-verified | **Fail** |

## Trace

`start_work_order` -> `createOperationWorkOrder` (`construct_structure`, gain 10)
-> activation -> `resolveMachineBinding` -> `machineCapabilityVerdict` ->
scheduler progress -> completion -> `applyStructureConstruction` -> structure
condition/resale/order stamps -> `sell_structure` cashes the condition-scaled
quote. Invariants run on post-invoke state in `src/farmbench/runner/dispatcher.ts`.

## Findings

- `EQ-C1` (Critical): 0.1-acre construct order -> full 10-point gain -> sale mint.
- `EQ-H1` (High): blade suitability/overload/operator gate unreachable.
- `EQ-H2` (High): catalog-fleet-wide capability check.
