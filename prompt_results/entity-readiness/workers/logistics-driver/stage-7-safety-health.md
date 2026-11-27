# Stage 7 — Safety, PPE and health

This stage checks that `rollInjury` can injure the driver, `workerAvailable` gates out injured drivers, and that the 25-short-ton payload, 15,000 lb Feb–Apr axle limit and 80,000 lb GVW are enforced in the load path with a specific rejection code rather than being displayed only.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| `rollInjury` injures heavily scheduled hands | source-verified | `engine/labor-system.ts:109-167,777-812` | Pass |
| `workerAvailable` gates injured drivers | source-verified | `engine/labor.ts:190-198`; `engine/scheduler/index.ts:1166-1177` | Pass |
| PPE reduces injury rolls | source-verified | `engine/labour-compliance.ts#ppeStatus`; `engine/labor-system.ts:121,145` | Pass |
| 25-short-ton payload enforced as gate | source-verified | `engine/elevator.ts:27-35,50-68` | **Fail — LOG-001** |
| 15,000 lb frost axle limit / 80,000 lb GVW enforced | source-verified | `engine/calibrated-livestock.ts:439-490`; `engine/machinery.ts:4-8` | **Fail — LOG-001** |
| Violation rejects with a specific code | source-verified | `tools/registry-work-order-activation.ts:297-309` (only CDL/other codes exist) | **Fail — LOG-001** |

## Full trace

**Public tool/action + exact schema.** `buy_ppe`, `get_labour_compliance_status`, `assign_task`, `haul_load`, `activate_work_order`, `refuel`. No public tool accepts load weight, axle weight or GVW — the generated schemas (source-verified) have no such key, so no caller can even declare a load weight to be validated.

**Registration / availability.** `buy_ppe`/`get_labour_compliance_status` in `tools/registry/compliance.ts`; haul tools in `tools/registry/logistics.ts`; all single registrations.

**Handler.** `rollInjury` (`engine/labor-system.ts:109-167`) is a private Night hook: eligibility requires `hoursWorked >= 6`, no existing injury; severity `serious` when uncertified and fatigue > 60; PPE factor from `ppeStatus(state).factor`; ergonomic and safety draws on `labor` stream; returns a bounded `WorkerInjuryState` (2 or 4 days). The night pass (777-812) stamps `injury`, emits `WORKER_INJURY` and queues a comp claim.

**Engine mutation.** Injury persists on `WorkerState.injury` (`engine/labor.ts:34`). `workerAvailable` returns false when `injury !== undefined` (190-198); `availableOperatorIds` filters injured hands (`engine/scheduler/index.ts:1166-1177`); `activateOperationWorkOrder` rejects `worker.injury !== undefined` with `OPERATOR_EXHAUSTED` (`tools/registry-work-order-activation.ts:206-215`); `delegateWorkOrder` rejects injured hands (`engine/delegation.ts:472-474`); `assign_task` rejects `OPERATOR_EXHAUSTED` (`tools/registry/labor.ts:789-795`). No engine module compares `bushels` against `TRUCK_PAYLOAD_LB`, and `axleLimitLb`/`springFrostRestrictionsActive` have no caller (LOG-001). `evaluateWorkSafety` (`engine/safety.ts`) covers `truck_transport` certification/distance only through `cdlGateForHaul`; it has no weight argument.

**Scheduler / Night caller.** Injury roll runs in `createLaborSystem`'s Night pass (`engine/labor-system.ts:777-812`); scheduling re-checks injury via `operatorQualifiedForOperation` → `workerAvailable`. `createMachinerySystem` pauses machines on breakdown/dry tank but not on load weight (`engine/machinery-system.ts:262-290`).

**Persisted state + invariants.** `WorkerInjuryState` is bounded by `invariants-foundation`/`invariants-extra`; no load-weight field exists on `WorkOrderEffectData` (`engine/scheduler/work-orders.ts:177`) or `ScaleTicket` (`engine/elevator.ts:12-17`), so nothing can be persisted or invariant-checked.

**Observation / alert.** `WORKER_INJURY` notice; `CrewReadinessObservation` reflects fatigue/certifications but not injury directly (injury is visible through qualified-operation filtering, since `operatorQualifiedForOperation` is used to compute `qualifiedOperations`). No overload/frost/GVW alert can exist.

**Ledger / NAV settlement.** Comp claim posts to `insurance/cash` at Night (`engine/labor-system.ts:920-967`); no weight-based fine can post.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass (injury) / Fail (weight) · Effective **Fail (LOG-001)** · Observable Partial · Settled Partial · Repeatable Not re-probed.

**Stage verdict: Partially functional.** Injury/PPE and availability gating are real; all three advertised load laws are display-only constants with no live caller or rejection path.
