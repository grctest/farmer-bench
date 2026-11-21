# Findings and fixes (v3) — crew-development farmer

Severity-ranked findings from a fresh audit of current source, with fixed-seed (`1`) dispatcher probes. All line citations were checked against the current `/workspace/farmer-bench/src` tree. This scenario has **no v1/v2 folder**; every finding is NEW to this scenario. Two items (CD-8, CD-9) are still-open cross-cutting residuals already tracked by the sibling `agent-readiness-v3/large-crew-multi-foreman-farmer/` audit (CF-11 and CF-5). Probe basis: `createRun({ seed: '1' })`, `createSession`, `invokeTool`, three interactive phases + reflection/`end_day` per day, plus targeted engine-level calls. No live model provider.

## Status summary

| ID | Severity | Status | Prior mapping | One-line evidence |
|---|---|---|---|---|
| CD-1 | High | NEW | — | `seam.specialty` written/validated but read by no production path; foundation comment is false. |
| CD-2 | Medium | NEW | — | `reliabilityScoreFor` reads a hire-time-fixed seam value; no attendance roll exists. |
| CD-3 | Medium | NEW | — | Duty completions read only by workforce.ts/tool/invariant; no score/pay/morale effect. |
| CD-4 | Medium | NEW | — | Exam draw keyed by (day, cert), no worker id; same-day retries repeat deterministically. |
| CD-5 | Medium | NEW | — | Closed `CARE_TASKS` list not in tool description/errors; `ditch_mowing` roster rejected. |
| CD-6 | Low | NEW | — | Specialty/reliability absent from readiness and `get_worker_performance`. |
| CD-7 | Low | NEW | — | Rotation uses global `completions.length`, not a per-duty counter. |
| CD-8 | Info | still-open | large-crew CF-11 | No profitable fixed-seed crew reference; economics uncalibrated. |
| CD-9 | Low | still-open | large-crew CF-5 | Night quit roll fixed at 0.05, ignores reported `resignationRisk`. |

---

## HIGH

### CD-1 — Specialty assignment is cosmetic

**Evidence.** `setWorkerSpecialty` (`src/farmbench/engine/workforce.ts:378-396`) writes `seam.specialty`, and `assertStandingDutiesState` (`src/farmbench/engine/state/invariants-extra.ts:1120-1122`) validates it against `isWorkerSpecialtyId`. But a whole-tree search finds **no production reader**: `workerSkillFactor` (`workforce.ts:511-522`) uses only `worker.skill` + `seam.performanceScore`; `gradeTaskWork` (`src/farmbench/engine/task-assignments.ts:450-467`) ignores it; `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:180-221`) gates on certs/skill only; the readiness view (`src/farmbench/engine/observe.ts:768-788`) omits it. The `foundation-seams.ts:338` comment "gates skill-sensitive care" is unimplemented. Probe: `machine_operator`/`milker` assignments returned OK and were stored, with no observable downstream change.

**Impact.** The persona's defining action — assigning the right specialist — returns no mechanical benefit. Only generic skill, certificates and coaching matter, so the "crew capability is the whole edge" strategy is not actually supported.

**Exact fix.** Make `seam.specialty` a live input: (a) add a bounded `specialtyFactor(state, workerId, task)` and multiply it into `workerSkillFactor` (`workforce.ts:511-522`) at both call sites (`src/farmbench/engine/crop-completion.ts:960`, `src/farmbench/tools/registry/labor.ts:797`); (b) gate skill-sensitive care in `gradeTaskWork`/`planChore` on the matching specialty (`task-assignments.ts:450-467,684-760`); (c) set the specialty on certification/training success (`workforce.ts:451-499`, `labour-management.ts:464`) to honour "earned by training"; (d) expose it in observation (stage 1 fix). Add a regression test asserting higher settled value for a matched specialist.

---

## MEDIUM

### CD-2 — Attendance reliability never rolls

**Evidence.** `reliabilityScoreFor` (`task-assignments.ts:381-391`) reads only `seam.reliabilityScore`. The sole write is at hire (`src/farmbench/tools/registry/labor.ts:309-322`) from the market candidate. `rollTaskAttendance` (`:403-444`), `advanceStandingDuties` (`workforce.ts:267-315`) and `advanceWorkerPerformanceNight` (`worker-performance.ts:219-280`) produce/consume attendance but never update the seam score or `noShowProb`.

**Impact.** The "rolling attendance-reliability" score the persona monitors is a frozen hire-time number; repeated no-shows never degrade it, so the agent cannot manage reliability.

**Exact fix.** Add a Night reliability roll called from `runNightDomainPasses` (`labor-system.ts:535-554`) that folds that day's duty completions and chore attendance into `seam.reliabilityScore` via bounded EWMA and recomputes `noShowProb` (`task-assignments.ts:394-401`); add a seed-1 no-show regression test.

### CD-3 — Duty attendance has no workforce consequence beyond the care ledger

**Evidence.** Whole-tree search: `standingDuties` is read only by `workforce.ts`, `tools/registry/workforce.ts` and `invariants-extra.ts`. `advanceWorkerPerformanceNight` reads `taskAssignments` only. Probe: a `no_show` duty completion was recorded but changed no score, pay or morale; only a `present` duty stamped `herd.care.recentTasks` (`workforce.ts:294-296`, verified `lastFedDay: 4`).

**Impact.** A "reliable crew" and an absent one are scored identically except for the indirect care-neglect channel; rosters are closer to a care-ledger scheduler than a workforce-development lever.

**Exact fix.** On `no_show` in `advanceStandingDuties`, debit `seam.reliabilityScore` and increment `incidentCount` (and an unpaid-day payroll adjustment); on `late`, a smaller debit. Wire the result into `workerPerformanceReport` so `get_worker_performance` reflects it.

### CD-4 — Certification exam RNG is not worker-addressed

**Evidence.** `attemptCertification` calls `bernoulli(p, seed, 'labour.cert', clock.day, certification, 0)` (`workforce.ts:457-465`); the signature is `(probability, seed, stream, day, phase, index)` (`src/farmbench/core/rng.ts:263-270`), so there is no worker id or attempt dimension. A failed retry on the same day re-rolls the same value while still charging `CERT_EXAM_COST_CENTS = 6000` (`:46`). Probe: two workers certifying the same cert on day 1 shared the pass outcome.

**Impact.** Retrying a failed exam on the same day is a guaranteed $60 loss with no feedback; different hands are not independent.

**Exact fix.** Use a worker- and attempt-addressed coordinate (e.g. `${certification}:${workerId}` and `index: attempts`), and return cost/pass-probability/next-attempt-day in the failure data (`tools/registry/workforce.ts:165-169`).

### CD-5 — Roster task vocabulary is undiscoverable

**Evidence.** `setStandingDuty` accepts only `isCareTask` values from `CARE_TASKS = [feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose]` (`src/farmbench/engine/care.ts:15-27,104`). The `manage_workforce` description (`tools/registry/workforce.ts:38-39`) and rejection payload (`:58-59,77-79`) never list them. Probe: `task: 'ditch_mowing'` (a valid chore kind) returned `VALIDATION_ERROR { task }`.

**Impact.** An agent cannot book a roster without guessing the closed vocabulary, and a natural chore name fails opaquely.

**Exact fix.** Enumerate `CARE_TASKS` in the tool description and `validTasks` in the error data; add a closed enum to the `manage_workforce` schema via `src/farmbench/tools/input-schema-fallbacks.ts` or a `get_care_tasks` read.

---

## LOW

### CD-6 — Key scores are absent from agent-facing readouts

**Evidence.** `CrewReadinessObservation` (`observe.ts:768-788`) has no `specialty` or `reliabilityScore`; `get_worker_performance` (`labor-performance.ts:111-121`) returns performance + farm-wide `delegationQuality` only. Probe confirmed both.

**Exact fix.** Add `specialty`, `reliabilityScore` and per-worker review counts to those payloads, preserving the deliberate separation of the three score fields.

### CD-7 — Duty rotation uses a global counter

**Evidence.** `advanceStandingDuties` picks `duty.assignees[completions.length % assignees.length]` (`workforce.ts:282-284`) from the whole-seam completions list. Probe with three duties showed interleaved selection driven by total completions, not a per-duty round robin.

**Exact fix.** Add `completionCount` to `StandingDutyRecord` (`workforce.ts:59-68`) and rotate on it; keep the bounded seam.

### CD-9 — Night quit roll ignores reported resignation risk (cross-cutting, large-crew CF-5)

**Evidence.** `resignationRisk`/`moraleBand` live in `src/farmbench/engine/crew-morale.ts` and are reported by `workerPerformanceReport` (`worker-performance.ts:283-307`), but the Night quit lottery in `src/farmbench/engine/labor-system.ts:71-73,722-730` still uses fixed `QUIT_PROBABILITY = 0.05` and `QUIT_MORALE_FLOOR = 15`.

**Impact.** Late pay raises the reported risk but not actual attrition, misleading a crew-retention agent.

**Exact fix.** Gate the quit draw on `resignationRisk(...)` as detailed in large-crew CF-5; add a late-pay vs current-pay seed-1 regression test.

---

## INFO

### CD-8 — No profitable fixed-seed crew result (cross-cutting, large-crew CF-11)

**Evidence.** `README.md:3-7` states the scripted driver is not reliably profitable; `lat.md/agent-readiness#Final remediation pass` and `lat.md/validity-evidence#Baselines` keep profitability floors/fixed-cost calibration open. Probe: a developed two-hand crew with no productive work hit cash −$20,916 by day 129, while the no-crew seed-1 run ended 1460 ticks with NAV ~$211,780.

**Exact fix.** After calibration, publish a seed-1 365-day crew reference with skill/cert/factor actuals and terminal NAV; this is a benchmark-data gap, not a crew defect.

---

## Regression baseline to preserve

- 401 registered tools exactly once; `manage_workforce` exposes roster/run_round/gaps/spend_limit/specialty/certify actions (`tools/registry/workforce.ts:30-177`).
- Closed specialties with skill floors and invariant validation (`workforce.ts:27-40`; `invariants-extra.ts:1120-1122`).
- Paid seeded exams grant real safety certificates matching `SAFETY_CERTIFICATIONS` and raise skill (`workforce.ts:402-508`; `safety.ts:55-59`).
- `APPROVAL_REQUIRED` spend gate on foreman delegation (`delegation.ts:462-463`); probe-verified.
- Standing duties materialise in the Night labour pass with seeded attendance and stamp the care ledger (`labor-system.ts:541` → `delegation.ts:235` → `workforce.ts:267-315`); probe-verified.
- Three separate score fields with neutral defaults and Night work-quality roll (`worker-performance.ts:16-18,219-280`; `task-assignments.ts:168,381`).
- Full suite reported green by the operator (3043 tests); no source files were modified by this audit.
