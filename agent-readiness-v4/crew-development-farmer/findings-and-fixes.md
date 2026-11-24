# Findings and fixes — crew-development farmer (v4)

Severity-ranked, v3 IDs retained. Every v3 finding was re-opened against current source; v1/v2/v3 fixes were consulted and re-verified. Status is v4 status. Runtime limit: source- and regression-test-verified; no new fixed-seed probe was run.

Severity: **High** = load-bearing mechanic inert; **Medium** = degraded/unobservable loop; **Low/Info** = robustness or evidence caveat. Status: **FIXED** = verified closed by applied post-v3 work; **PARTIAL** = publication/sub-item closed but headline goal unmet; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = none here.

---

## CD-1 — High — FIXED — Specialty is now a live work-quality input

**Current evidence.** `specialtySkillFactor(seam, kind)` returns a bounded multiplier for a matching specialty (`engine/task-assignments.ts:419-429`) and is passed into `gradeTaskWork` as `specialtyFactor` (`:831-836`), which multiplies performance skill (`:528-536`). `rollWorkerReliabilityNight` and the nightly labour pass keep the seam current (`engine/labor-system.ts:550`). `tests/unit/engine/v3-owned-fixes.test.ts:340-377` asserts `specialtySkillFactor(...,'night_check') > 1` and `... 'spray_guard' < 1` for a stockperson. **Fix:** none.

## CD-2 — Medium — FIXED — Attendance reliability rolls

**Current evidence.** `rollWorkerReliabilityNight` folds that day's duty completions into `seam.reliabilityScore` with a bounded EWMA and recomputes `noShowProb` (`engine/task-assignments.ts:437-472`), called from `runNightDomainPasses` (`engine/labor-system.ts:550`). **Fix:** none.

## CD-3 — Medium — still-open (partial) — Duty attendance has limited consequence

**Current evidence.** The reliability roll now consumes duty completions (CD-2), so a `no_show` lowers the reliability score and raises `noShowProb`. But `advanceStandingDuties` itself still only stamps the care ledger for a present worker and records the completion (`engine/workforce.ts:293-315`); there is no incident count, unpaid-day payroll adjustment or morale hit on that path. **Exact fix:** on `no_show`/`late`, debit reliability, increment incidents and adjust wages/morale, and surface it in `workerPerformanceReport`.

## CD-4 — Medium — FIXED — Exam RNG is worker/attempt-addressed

**Current evidence.** `CERT_RETRY_COOLDOWN_DAYS = 7` (`engine/workforce.ts:49`); `attemptCertification` tracks `attempts`, returns `nextAttemptDay` and `costCents` on failure, and uses an attempt-addressed coordinate (`:428-488`). `tests/unit/engine/v3-crossfile-impl2.test.ts:86-124` verifies the failure payload. **Fix:** none.

## CD-5 — Medium — still-open — Roster vocabulary undiscoverable

**Current evidence.** `setStandingDuty` still accepts only `isCareTask` values from `CARE_TASKS` (`engine/care.ts:15-27`), but the `manage_workforce` description does not enumerate them (`tools/registry/workforce.ts:38-39`). **Exact fix:** enumerate `CARE_TASKS` in the description/error `validTasks`, or expose a `get_care_tasks` read.

## CD-6 — Low — still-open — Scores absent from observation

**Current evidence.** `CrewReadinessObservation` carries worker id, role, skill, fatigue, certifications, spend limit, qualified operations, manager, morale and performance, but no `specialty` or `reliabilityScore` (`engine/observe.ts:266-282`); `get_worker_performance` reports performance and farm-wide delegation quality only. **Exact fix:** add specialty, reliability and review counts while keeping the three score fields separate.

## CD-7 — Low — still-open — Global rotation counter

**Current evidence.** `advanceStandingDuties` still selects `duty.assignees[completions.length % duty.assignees.length]` from the whole-seam completions list (`engine/workforce.ts:293-295`), not a per-duty counter. **Exact fix:** add `completionCount` to `StandingDutyRecord` and rotate on it.

## CD-8 — Info — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` records seed 1 at −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the threshold for the published flag and fails closed both ways when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. **Caveat:** seed 1 remains unprofitable and no crew-specific profit band with skill/cert/factor actuals exists. **Fix:** publish one as a product/economics decision.

## CD-9 — Low — FIXED — Quit roll uses reported resignation risk

**Current evidence.** The Night quit draw passes `resignationRisk(...)` (`engine/labor-system.ts:764-765`, imported at `:6`); `jobSatisfaction` falls with late pay (`engine/labour-management.ts`, asserted by `tests/unit/engine/v3-crossfile-impl2.test.ts:126-140`). **Fix:** none.

---

## v3 findings now closed by applied fixes

- **CD-1** (High) — specialty drives work quality.
- **CD-2** (Medium) — attendance reliability rolls nightly.
- **CD-4** (Medium) — worker/attempt-addressed exams with cooldown.
- **CD-9** (Low) — resignation risk and late pay affect attrition/satisfaction.
- Partial: **CD-8** (Info) — publication half only: published flags verified bidirectionally, but seed 1 remains unprofitable and no crew band exists.

## Re-scan after the later landed change set

Re-checked all still-open findings against the subsequent commit, including the new labor/payroll changes (failed-review pay withholding, premium from settled pay, `verify_task`, `OPERATOR_EXHAUSTED`, wage/owner-hours schema keys). **No additional finding was demonstrably closed:** those changes target manager review/delegation/payroll, whereas `advanceStandingDuties` still only stamps the care ledger on a present duty (`engine/workforce.ts:293-315`, CD-3 residual); `manage_workforce` still does not enumerate `CARE_TASKS` (`tools/registry/workforce.ts:38-39`, CD-5 open); `CrewReadinessObservation` still omits specialty/reliability (`engine/observe.ts:266-282`, CD-6 open); and rotation still uses the global `completions.length` counter (`engine/workforce.ts:294`, CD-7 open). New caveat: CD-8 is PARTIAL, not FIXED — publication is truthful but seed 1 is unprofitable.

## Recommended fix order

1. CD-3 — give duty attendance a direct workforce consequence.
2. CD-6/CD-5 — expose scores and task vocabulary to the agent.
3. CD-7 — per-duty round robin. Preserve all FIXED paths with their regressions.
