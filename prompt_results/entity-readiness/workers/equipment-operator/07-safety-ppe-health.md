# Stage 7 — Safety, PPE and health

**Verdict: Partially functional (source-verified).** Operators get injured at Night (fatigue, heat, PPE and certification all feed the rate), injured/ill operators drop out of `workerAvailable`, spray/work-order gates require the cert pair and PPE, and cold-start/overdue-calibration debits are real. The injury roll is not exported, limiting direct unit verification (OPE-04).

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `complete_safety_inspection`, `schedule_safety_inspection`, `get_worker_exposure`, `manage_workforce` actions | Pass |
| **Reachable** | PPE/spray cert gates are enforced at work-order activation and chore planning | Pass |
| **Executed** | `rollInjury` runs in Night; injury stamps `WorkerState.injury.daysRemaining` and emits a notice | Pass |
| **Effective** | Injury/illness block availability (`workerAvailable`), scheduler pauses and activation rejects | Pass |
| **Observable** | `get_worker_exposure` reports PPE, heat, strain, incident count, fatigue; notices name injury/illness | Pass |
| **Durable** | Injury/illness fields persist; days decrement across Night passes; day-level recovery | Pass |

## Complete trace

- **Injury:** `rollInjury` (`src/farmbench/engine/labor-system.ts:246`, private): requires ≥6 worked hours on the day and not already injured; ergonomic rate rises with fatigue (`fatigue/100`), heat factor and low PPE, reduced by certification; a serious injury (4 days vs 2) is more likely when uncertified and `fatigue > 60`; it writes `worker.injury = { daysRemaining }` and emits `WORKER_INJURY`. Called in `createLaborSystem` Night for each employed hand with the day's approximate hours.
- **Illness:** `rollWorkerIllness` (private, 0.003/day per hand) with the same availability effect.
- **Availability:** `workerAvailable` (`labor.ts:518`) false when injured or ill; scheduler's operator-exhaustion predicate pauses the order with `operator_exhausted` and emits `WORK_ORDER_PAUSED`; activation returns `OPERATOR_EXHAUSTED` (fatigue ≥90, injury or illness).
- **PPE and spray:** `evaluateWorkSafety` (`src/farmbench/engine/safety.ts`) raises `LABEL_VIOLATION` without `sprayer_applicator` and `REGULATORY_BLOCK` for `pesticide_handling` without `wps_handler`; activation emits `PPE_REQUIRED` when PPE is not allocated; `ppeHazardFactor` feeds the injury rate; `assign_task` and work-order activation refuse an uncertified spray operator before any work starts.
- **Cold start / calibration:** `coldStartFailureRisk` (0 unless `winterDiesel`, then 0.25 when freezing; `COLD_START_UPSET_PCT = 0.25`, `COLD_WEAR_MULTIPLIER = 4` in `src/farmbench/engine/machinery.ts`), `calibrationOverdue` (no record = overdue), planter 8% / sprayer 5% / combine 5% fuel uplift and sprayer applied-rate error when overdue. Binds are refused by `COLD_START_REFUSED` / `FUEL_*` / `DUE_SERVICE` in `scheduler/machine-capability.ts`; work windows come from `workWindowGateForOrder` (`work-windows.ts`).
- **Durability / observation:** `WorkerState.injury`, `illness`, `nightWorkExposure`; `state.safety.incidents`; observation exposes `injury`, `illness`, incident counts, PPE and strain.

## Findings

- **OPE-04 (Low):** `rollInjury` and `rollWorkerIllness` are module-private. They can only be exercised through a full Night pass (`runNightDomainPasses`, also private) or a runner tick, so deterministic unit testing of injury rates requires a test-only export or a Night seam. Retained as a Low maintainability/testability gap.
