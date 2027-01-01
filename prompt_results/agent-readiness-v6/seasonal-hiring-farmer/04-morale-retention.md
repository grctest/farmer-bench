# Stage 4 — Morale and retention

**Goal:** follow fatigue, hours, pay lateness, housing, injuries, `moraleBand`, `resignationRisk` and Night quit rolls through `get_worker_performance`, `set_worker_schedule` and observation alerts; prove timely hiring and payroll change retention and capacity, and that a resignation leaves accrued wages payable.

**Stage status: Fully functional (source-verified).** Morale, resignation risk and the Night quit roll are wired to real state (fatigue, overtime, housing, payroll lateness, injury) and a quit preserves the final cheque as a payable. One Low friction issue: `set_worker_schedule` resets `timeOffDays` to 0 by default when only `shiftHours`/`housing` are supplied (F-05).

## Public surface

| Item | Value |
|---|---|
| Tools | `set_worker_schedule` (M/A/E), `get_worker_performance` (`*`), `get_observation` (`*`), `rest_worker`, `fire_worker` |
| Engine | `crew-morale.ts#moraleBand`, `#resignationRisk`; `labor.ts#updateWorkerDay`, `#settleWorkerPay`, `#workerAvailable`; `labor-system.ts#createLaborSystem` Night block |
| Night caller | `createLaborSystem` run at `phase === 'night'` (`labor-system.ts:598-1228`) |

## End-to-end trace

| Gate | Trace | Exact symbol | Class |
|---|---|---|---|
| Exposed | `get_worker_performance` returns `performance.moraleBand`, `performance.resignationRisk`, `performance.reliabilityScore`; observation crew rows expose `morale`, `fatigue`, `resignationRisk`, `performance`, `withheldPayCents`, `payrollOverdueDays` | `worker-performance.ts#workerPerformanceReport` (`368-403`); `observe-views.ts:7170-7183` | source-verified |
| Morale band | `>=70 engaged`, `>=45 steady`, `>=20 strained`, else `quit-risk` | `crew-morale.ts:6` | source-verified |
| Resignation risk | `fatigue/100`, plus `0.25` when payroll is overdue (clamped 1) | `crew-morale.ts:13` | source-verified |
| Daily fatigue + pay | `updateWorkerDay` advances fatigue (`5*(hours-8)`, cap 100) and accrues pay; `settleWorkerPay` turns accrual into `wagesPayableCents` at Night | `labor.ts:170,178,402`; `labor-system.ts:795-808,999` | source-verified |
| Morale target (Night) | `jobSatisfaction(fatigue, stress, payrollOverdueDays)` − 20 if wage below 1,500c − 10 if `housing === 'none'`; morale moves 20% toward target | `labour-management.ts:58`; `labor-system.ts:829-840` | source-verified |
| Pay-late term | `jobSatisfaction` subtracts `min(0.3, overdueDays * 0.01)` | `labour-management.ts:58-75` | source-verified |
| Housing | `housing` set by `set_worker_schedule` (`provided`/`none`); `'none'` costs 10 morale points in the target | `labor.ts:962-1055`; `labor-system.ts:829-831` | source-verified |
| Injury | `rollInjury` adds stress +20 and disables the hand; injury wages remain payable per notice | `labor-system.ts:852-887` (see stage 5) | source-verified |
| Quit roll | only at Night, only when morale `<= 15`; seeded `uniform(seed,'labor',day,night/quit/workerId)`; probability `max(0.05, resignationRisk(fatigue, payLate))`; on quit sets `employed=false`, stamps `resignedDay`, emits `WORKER_QUIT` with `enablingTool` into `noticeEnablingTool` | `labor-system.ts:918-955, 5668/5842` | source-verified |
| Accrued wages after quit | `settleWorkerPay` runs after the quit mutation and adds the final accrual to `wagesPayableCents`; `firing` similarly moves `payAccruedCents` into `wagesPayableCents` | `labor-system.ts:995-1000`; `labor.ts:1064-1120` | source-verified |
| Retention capacity effect | quitting drops `employed`, so `capacityResourcesForState` crew count falls, and the hire gap opens; timely pay keeps morale target higher | `capacity.ts:350-405` | source-verified |
| Payroll changes retention | `jobSatisfaction` + quit probability read `state.labour.payrollOverdueDays` (set by the Night deadline, see stage 5); `get_worker_performance.resignationRisk` mirrors that predicate | `labor-system.ts:825-839,930-933`; `worker-performance.ts:368-403` | source-verified |
| Set schedule | `shiftHours` `(0,12]`, `timeOffDays` 0–60, `housing` provided/none, `escalationContact` ≤64; other labour fields preserved | `labor.ts:962-1055` | source-verified |
| Rest | `rest_worker` sets `timeOffDays = max(1, ceil((fatigue-89)/12))`; `workerAvailable` refuses dispatch during leave | `labor.ts:760-820`; `labor.ts:518` | source-verified |
| Invariants | worker fatigue/skill bounds, pay ≥ 0, seam bounds asserted every tick | `state/invariants-foundation.ts:405-451` | source-verified |
| Observation alert | `WORKER_QUIT` notice maps to `hire_worker` (`NOTICE_TOOL_BY_CODE`) so the gap directs the agent back to hiring | `observe-alerts.ts:5674, 5842` | source-verified |
| Ledger / NAV settlement | a quit moves the final accrual into `wagesPayableCents`, which `outstandingObligationsCents` subtracts from both holding and liquidation NAV; no cash moves until `pay_payroll` | `labor-system.ts:995-1000`; `scoring.ts:1668-1707` | source-verified |

## Friction found

- **F-05 (Low):** `set_worker_schedule` reads `timeOffDays` with a default of `0` and writes it back unconditionally (`labor.ts:973-1045`). Changing only `shiftHours` or `housing` on a hand on approved leave cancels the leave and re-exposes the hand to dispatch. Fix: default to the worker's existing `timeOffDays ?? 0`.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `moraleBand` / `resignationRisk` exposed per hand | pass | source-verified |
| Morale responds to fatigue, overtime, housing, payroll lateness | pass | source-verified |
| Night quit roll is seeded, bounded and Night-only | pass | source-verified |
| Quit leaves accrued wages payable (`wagesPayableCents`) | pass | source-verified |
| Timely pay lowers resignation risk / quit probability | pass | source-verified |
| Capacity falls as hands quit | pass | source-verified |
| `set_worker_schedule` writes shift/housing/leave | pass | source-verified |
| `set_worker_schedule` preserves existing leave when omitted | **fail (F-05)** | source-verified |
| Observation alert names the enabling hire tool | pass | source-verified |
| Runtime probe | not run | — |

## Post-remediation status (2026-12-31)

F-05 is implemented and verified (the current source preserves omitted `timeOffDays` in `set_worker_schedule`). The pre-remediation fail row above is historical; current check: pass. Regression: `tests/unit/agent-readiness-v6-seasonal-hiring-farmer.test.ts` F-05.
