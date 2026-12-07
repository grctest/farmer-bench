# Equipment operator stages 9–12: duties, failures, observation, economics

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 9 — Operator duties and interactions with systems

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Work orders mutate crops via scheduler | `engine/scheduler/index.ts` dispatch loop (`:1622,1726,1736,2054`) | source-verified |
| Hauling changes inventory | haul operations in scheduler + `storage-logistics.ts` | source-verified (dispatch path) |
| Machine setup gates | `scheduler/machine-capability.ts` (cold start, trafficability, calibration) | partially traced (OPE-03) |
| Cold-start constants | `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER` (`engine/machinery.ts`) | source-verified (declared) |
| Observation | `buildObservation` (`engine/observe.ts`) | source-verified (exists; field coverage partial) |

Operator work reaches the real crop/machine engines through the scheduler dispatch loop. Whether
`buildObservation` surfaces every operator field (skill, certs, fatigue, hours, calibration,
next enabling tool) in one place was only partially checked.

**Verdict: partially functional / partially verified.**

## Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts:438-445`), `rollTaskAttendance` (`:531-568`) | source-verified |
| Injury | `rollInjury` (`labor-system.ts:211-276`) | source-verified |
| Quit | `resignationRisk` + lottery (`labor-system.ts:856-888`) | source-verified |
| `OPERATOR_EXHAUSTED` | `labor.ts:451-463`, `delegation.ts:697-703`, `registry/labor.ts:1145-1168` | source-verified |
| Missing cert / low skill | `OPERATOR_NOT_QUALIFIED` (`delegation.ts:711-716`, `scheduler/index.ts:326-375`) | source-verified |
| Over-cap | `workerWithinDailyShiftCap` (`scheduler/index.ts:316-320`) | source-verified |

All rejections are specific and non-destructive; none mint cash. Queued work remains reassignable
through `delegate_work_order`.

**Verdict: fully functional.**

## Stage 11 — Observation, status and next enabling tool

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Capacity readout | `capacityTruthView` (`capacity.ts:707-722`) | source-verified |
| Performance report | `workerPerformanceReport` (`worker-performance.ts:329-365`) | source-verified |
| Hire-market readout | `get_hire_market` (`registry/labor.ts:853-915`) | source-verified |
| Rejection enabling tools | e.g. `rest_worker`, `manage_workforce` in rejection payloads | source-verified |

Rejections carry enabling-tool hints (`rest_worker`, `train_worker`, `manage_workforce`), so an
agent can recover without hidden state. Full one-shot observation coverage was not exhaustively
checked.

**Verdict: functional.**

## Stage 12 — Economics, invariants and repeatability

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Wages at machinery band | 1800–3200¢/h (`labour.json:4-8`), paid via `settleWorkerPay` | source-verified |
| Overtime premium once | `dailyLaborCycle` (`labor-system.ts:147-165`) | source-verified |
| Payroll penalty + comp | `labour-management.ts:776-797` | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts`) | source-verified |

The economic chain (band wage → overtime premium → payroll penalty → comp premium → morale-driven
quit) is real and settles once. A second-season durability run and a fixed-seed 365-day operator
profitability run were **not re-probed**, so no profitability claim is made.

**Verdict: partially functional** (technical support real; repeatability unprobed).
