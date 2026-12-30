# Gate 04 — Effective

Pass criteria: the intended production, quality, risk, compliance or economic variable
changes; dependent reads and settlement consume persisted truth rather than caller labels;
every sale outlet enforces the same gates.

| Effect | Engine mutation | Evidence |
|---|---|---|
| wage band | `WorkerState.hourlyWageCents` set inside band; `WAGE_OUT_OF_BAND` otherwise | source-verified |
| onboarding ramp | `capacityResourcesForState` `effectiveCrewHoursFactor` = mean(1/1.25 while ramping) × clarity factor; `planChore` multiplies `effectiveHours` by `1.25` and vague `1.5` | source-verified |
| fatigue | `fatigueGainForHours` = `min(100, 5 * max(0, hours - 8))` in `updateWorkerDay` | source-verified |
| night recovery | `nightFatigueAfterRecovery` subtracts `NIGHT_FATIGUE_RECOVERY_POINTS` (12) per surviving employed hand | source-verified |
| no-show | `noShowProbFor` → `rollTaskAttendance` in `planChore`; no-show plan has `effectiveHours 0`, `payCents 0` | source-verified |
| injury | `rollInjury` (Night, ≥6 hours) writes `worker.injury`; `workerAvailable` blocks the hand | source-verified |
| quit | `resignationRisk` + morale ≤ 15 → `employed: false`, `resignedDay` stamped | source-verified |
| skill in harvest | `workerSkillFactor` (skill 0.5–1.5 bonus, performance, fatigue debit) in `crop-completion-harvest.ts` | source-verified |
| soil test latency | `soilTestTurnaroundDays` 1–3 business days; `SoilTestRecord.availableAt`; `soilTestResultAvailable` gates the read | source-verified |
| soil test credit | `settleSoilTestNitrateCredits` called by `finance-system` Night (via `settleStripTrialsNight`) | source-verified |
| irrigation | `irrigate_field` → `land-water` soil water; no caller-supplied moisture | source-verified |

- Dependent reads (harvest settlement, N recommendation, field observation) consume the
  persisted `soilTests`/`workerSeams`/`worker` state, not caller labels (`source-verified`).
- `get_corn_mrtn_n_rate_band` subtracts a completed, available soil test's nitrate credit
  (`source-verified`, `lat.md/precision-agronomy.md`).

Verdict: **pass** (source-verified).
