# Gate 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Dispatcher guard chain and commit | `runner/dispatcher.ts#invokeToolCore` (1084) validates, normalizes via `tools/registry-types.ts#normalizeToolArgKeys` and commits `result.state` after `assertStateInvariants` (1618–1641) | source-verified |
| Idempotency | content hash of tool name + args + phase + round with optional `callId`; three-strike lock (`dispatcher.ts#invokeToolCore`) | source-verified |
| Handler route for specialty/hire | `workforce.ts#workforceToolEntries.invoke` case `hire`/`specialty` → `setWorkerSpecialty`; single registered `manage_workforce` | source-verified |
| Qualification re-checked at execution | `scheduler/index.ts#runScheduler` calls `operatorQualifiedForOperation` on every active order (`~941`) and on binding (`~1283`, `~1296`) | source-verified |
| One operator cannot drive two machines | `usedOperatorIds`/`claimedOperatorIds` sets in `runScheduler` (`~1264`, `~1088`); `operatorIds.find(candidate => !usedOperatorIds.has(candidate), ...)` | source-verified |
| Machine revalidation each tick | `machineCapabilityVerdict` at `scheduler/index.ts:1044` pauses active orders on grounding/lay-up/fuel/overdue-service | source-verified |
| No-show roll at execution | `noShowProbFor` + `rollTaskAttendance` at `scheduler/index.ts:908–936` pause the order with zero progress and no wage | source-verified |
| Capacity shortfall stays queued with enabling tool | `CAPACITY_SHORTFALL` effect at `scheduler/index.ts:1383–1402` names `hire_contractor` | source-verified |
| Night systems run | `labor-system.ts#runNightDomainPasses` (520) calls `advanceDelegationNight` (which calls `workforce.ts#advanceStandingDuties`), `rollWorkerReliabilityNight`, `advanceWorkerPerformanceNight`, `advanceWorkWindowNight`, `settleDueContractorBookings`, `advanceLabourComplianceNight`; invoked at `labor-system.ts:1174` | source-verified |
| Tick order | `engine/tick.ts#CANONICAL_SYSTEM_ORDER`: scheduler before machinery before labor before finance/scoring/observation; `runTick` runs all systems then `assertStateInvariants` | source-verified |
| Rejected activation rolls back | `registry-work-order-activation.ts` returns `{ state, code: verdict.code }` unchanged on failed capability/header/settings/fuel gates (`~938`, `~948`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce`, `hire_worker`, work-order create/activate verbs, `assign_task`, `train_worker`, `coach_worker`; schemas from `TOOL_REGISTRY`/`exportToolSchemas`.
- **Registration / availability:** one entry per tool in `TOOL_REGISTRY`; phase M/A/E for mutations; `hire_contractor` policy gate; read tools phase `*`.
- **Handler:** registry handlers return replacement `FarmState`; `invokeToolCore` applies the shared guard chain and invariant check.
- **Engine mutation:** `setWorkerSpecialty`→seam; `reserveWorkOrder`/`activateWorkOrder`→binding; `runScheduler`→hours, fuel costs via `postWorkOrderCosts`, wear via `applyMachineWear` in the machinery tick.
- **Scheduler/Night caller:** `createSchedulerSystem` (`scheduler/index.ts:2282`) wraps `runScheduler`; `createLaborSystem` runs the daily/Night crew pass; `createMachinerySystem` runs the nightly fleet wear/breakdown/calibration pass.
- **Persisted state/invariants:** all mutations land in `FarmState` and are validated by `assertStateInvariants` before commit and on every tick.
- **Observation/alert:** `WORK_ORDER_PAUSED`, `CAPACITY_SHORTFALL`, `WORK_ORDER_REASSIGNED`, `DUTY_*`, `WORKER_INJURY` effects/notices; `buildObservation` projects them.
- **Ledger/NAV:** `postWorkOrderCosts` posts fuel (`fuel`) and wear (`repairs`) against `cash`/`inventory`; contractor bookings post through `coop-system.ts#settleDueContractorBookings`.
- **Exact source symbols:** `invokeToolCore`, `normalizeToolArgKeys`, `setWorkerSpecialty`, `runScheduler`, `operatorQualifiedForOperation`, `machineCapabilityVerdict`, `runNightDomainPasses`, `createSchedulerSystem`, `runTick`, `postWorkOrderCosts`.

## Assessment

**Pass.** The dispatcher, scheduler and Night paths are wired and re-validate qualification/machine capability on every tick; rejected orders do not consume fuel, hours or crop work. Contractor fallback is an actionable notice rather than an automatic re-route (MO-02), and Night duty-hour accounting has the MO-06 defect; neither prevents the loop from executing.
