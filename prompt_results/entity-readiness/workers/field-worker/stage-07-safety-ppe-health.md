# Stage 07 — Safety, PPE and health

## Scope

Verify `rollInjury` can injure the field worker and `workerAvailable` gates out injured
workers; fatigue interacts with injury risk; an injured worker's queued work remains
recoverable; any PPE/spray-adjacent gate for field tasks is real; nightly recovery of 12 is
applied only to surviving workers.

## Evidence matrix

| Claim | Symbol | Where | Result | Evidence |
|---|---|---|---|---|
| injury roll exists | `rollInjury(state, worker, hoursWorked, seed, day, yearIndex, heatFactor)` | `labor-system.ts:246` | pass | source-verified |
| eligibility: ≥6 h, not already injured/ill | same (`hoursWorked < 6 → undefined`) | same | pass | source-verified |
| fatigue raises hazard | `ergonomicInjuryRate(hours, fatigue, ppe, certified)`; `safetyIncidentRate(..., fatigue, ...)` | same | pass | source-verified |
| PPE affects hazard | `ppeStatus(state).factor`, `ppeEligible`, `ppeStocked` | same; readiness | pass | source-verified |
| injury removes availability | `workerAvailable` returns false on `injury !== undefined` | `labor.ts:518` | pass | source-verified |
| recovery only for surviving employed hands | `isNight && employed` gate before `nightFatigueAfterRecovery` | `labor-system.ts` | pass | source-verified |
| injury ticks down nightly (leave exempt/counted) | `injury.daysRemaining - 1` on Night | `labor-system.ts` | pass | source-verified |
| salary still payable after injury | `settleWorkerPay` does not cancel `payAccruedCents` | `labor.ts:402` | pass | source-verified |
| queued work recoverable | scheduler pauses an active order when the hand is exhausted/injured; `resume_work_order` rebinds | `scheduler`, `carry-over` docs + code | pass | source-verified |
| comp claim written | `compClaims.push({...})` on injury; posted Night | `labor-system.ts` | pass | source-verified |
| weather heat factor | `heatInjuryFactor(nightWeather.tMaxC)` | same | pass | source-verified |

## Trace

- **Exposed:** `schedule_safety_inspection`, `complete_safety_inspection`,
  `get_safety_status`, `set_workers_comp` exist; `rest_worker` recovers.
- **Reachable:** state-derived; no caller risk input.
- **Executed:** Night labor pass rolls injury on eligible hands; wages remain accrued.
- **Effective:** the hand disappears from `workerAvailable` and from `bindableCrew`.
- **Observable:** readiness publishes `injury`, `illness`, `ppeFactor`, `ppeEligible`;
  `WORKER_INJURY` notice emitted.
- **Recoverable:** `rest_worker` / time off; injury clears after its days; the scheduler
  re-checks the bound hand each tick.

## Findings

- No new finding. (Prior/fixed items — per-role wage bands, overtime multiplier — remain in
  place and are not re-reported.)

## Verdict

**pass** (source-verified).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
