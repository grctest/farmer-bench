# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

Prompt section 3.10: do `late`/`no_show` duty status, `noShowProbFor`, `rollInjury` and
`resignationRisk` degrade availability while chores stay queued/reassignable; do stale
bedding, a failed health-duty review, a sub-skill specialty assignment and a night-work
overload each produce a specific non-destructive outcome; and does none of them mint cash or
crash the harness?

## Evidence matrix

| Failure | Behaviour in source | Code / outcome | Non-destructive | Evidence |
|---|---|---|---|---|
| Duty `no_show` | no care stamp, `lastDone` unchanged (duty stays due), full day's pay deducted, morale −5, reliability −0.05, `DUTY_NO_SHOW` notice | `advanceStandingDuties` (~900–995) | yes; duty remains rosters and retries next interval | source-verified |
| Duty `late` | care applied, stamp advanced, half day's pay deducted, morale −2, reliability −0.02, `DUTY_LATE` | `advanceStandingDuties` | yes | source-verified |
| Duty unavailable (unavailable/skill/specialty) | `careTaskBlocker` blocker → `DUTY_UNAVAILABLE` notice and a `no_show` completion; no state mutation | `advanceStandingDuties` (~850–880) | yes | source-verified |
| `noShowProbFor` | reads seam `noShowProb` else `1 − reliabilityScore` (clamped 0..1) | `task-assignments.ts#noShowProbFor` | n/a | source-verified |
| Injury | Night `rollInjury` sets `injury`, emits `WORKER_INJURY`, prices a comp claim; `workerAvailable` false until healed | `labor-system.ts#rollInjury`, `labor.ts#workerAvailable` | yes | source-verified |
| Resignation | morale ≤ 15 + seeded draw → `employed=false`, `WORKER_QUIT` notice; accrued wages remain payable | `labor-system.ts` (~930–955) | yes | source-verified |
| Failed critical review | `verifyTask` sets `failed`, withholds pay into `withheldPayCents`, nightly `CRITICAL_TASK_REVIEW_FAILED` notice with `verify_task` hint | `delegation.ts#verifyTask`, `labor.ts#settleWorkerPay` | yes; re-openable | source-verified |
| Sub-skill specialty | `setWorkerSpecialty` → `SKILL_TOO_LOW`; `careTaskBlocker` → `SKILL_TOO_LOW` / `SPECIALTY_REQUIRED` | `workforce.ts#setWorkerSpecialty`, `#careTaskBlocker` | no state change | source-verified |
| Stale bedding | 0.25 health/day + dairy mastitis pressure; `herdCare` reason `'bedding'` and `beddingAgeDays` | `care.ts#beddingStalenessPenaltyPerDay`, `livestock-tick.ts` | yes (recoverable by bedding chore) | source-verified |
| Night-work overload | over successive nights exposure accrues +5 fatigue each, minus 12 recovery; `workerAvailable` refuses at fatigue ≥ 90 | `labor-system.ts#nightFatigueAfterRecovery`, `labor.ts#workerAvailable` | yes | source-verified |
| Repeat `run_round` | pays `CARE_TASK_SPECS.costCents` on **every** call while `recordCareTask` drops the duplicate health effect after the first per-tick/day claim | `workforce.ts#runDutyRound` | cash can be wasted (no mint) | source-verified (LW-03) |
| Cash shortage | `runDutyRound` returns `INSUFFICIENT_FUNDS` before paying; `husbandry_task` returns `INSUFFICIENT_FUNDS`; `advanceStandingDuties` **does not check cash at all** | `workforce.ts#runDutyRound`, `tools/registry/animal-care.ts` | **no** — night path can drive cash negative/past the gate | source-verified (LW-01) |

## Notes

- No path in scope mints cash. The critical failure is the opposite: `advanceStandingDuties`
  applies the care task with no `CARE_TASK_SPECS.costCents` debit and no cash check (LW-01).
- `rollInjury` and `resignationRisk` are seeded and bounded, and the harness has invariant and
  summary checks after each tick (`runTick`), so a crash would surface as an invariant error.

## Stage verdict

**Partially functional** (source-verified). Most failure paths are specific and
non-destructive; the night standing-duty path bypasses the cost gate and cash check (LW-01),
and a repeated manual round burns cash without care benefit (LW-03).
