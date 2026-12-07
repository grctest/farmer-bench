# Equipment operator stages 1–4: identity, assignment, skills, scheduling

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 1 — Identity, role string and how the agent hires it

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Default role `operator` | `hire_worker`: `role = stringArg(input,'role') || 'operator'` (`tools/registry/labor.ts:340`) | source-verified |
| Valid roles | `['operator','field','livestock','logistics','foreman']` (`registry/labor.ts:341-354`) | source-verified |
| Role→band map | `ROLE_WAGE_BAND.operator = 'machinery'` (`engine/labour-management.ts:139-145`) | source-verified |
| Machinery band | 1800–3200¢/h (`catalog/data/labour/labour.json:4-8`) | source-verified |
| Wage validated in band | `WAGE_OUT_OF_BAND` (`registry/labor.ts:478-484`) | source-verified |
| Skill 0.3–2.0, default 1 | `registry/labor.ts:416-429` | source-verified |
| Shift ≤12, default 8 | `registry/labor.ts:485-496` | source-verified |
| Morale 75, fatigue 0 | `WorkerState` creation (`registry/labor.ts:605-619`) | source-verified |
| Reliability 0.6–0.98 | `registry/labor.ts:526-536` | source-verified |
| No-show 0–0.4 | `registry/labor.ts:537-551` | source-verified |
| Workers-comp default covered | `registry/labor.ts:584-597` | source-verified |
| Immediate availability | `workerAvailable` (`engine/labor.ts:451-463`) | source-verified |

The `machinery`/`operator` key mismatch is real but handled: wage resolution reads
`ROLE_WAGE_BAND[role]`, so an operator is paid from the `machinery` band (OPE-01 documents the
mismatch). Hire also clamps a declared skill to the seeded market ceiling
(`registry/labor.ts:396-422`).

**Verdict: fully functional**, with a documentation-level band-name mismatch.

## Stage 2 — Best and worst assignment and working conditions

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Qualification gate | `operatorQualifiedForOperation` (`engine/scheduler/index.ts:278-392`) | source-verified |
| Spray certs required | `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` (`scheduler/index.ts:186-192,370-375`) | source-verified |
| Haul skill floor + CDL/exemption | `HAUL_MIN_SKILL = 0.5`, `cdlGateForHaul` (`scheduler/index.ts:189,376-390`) | source-verified |
| Specialty min skill | `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`workforce.ts:32`), applied `scheduler/index.ts:353-358` | source-verified |
| Shift×1.5 cap | `workerWithinDailyShiftCap` (`scheduler/index.ts:316-320`) | source-verified |
| Fatigue ≥90 exhausted | `workerAvailable` (`labor.ts:460`) | source-verified |

Each worst-case gate rejects at binding with a specific code (`OPERATOR_NOT_QUALIFIED`,
`OPERATOR_EXHAUSTED`, `REGULATORY_BLOCK` inside the CDL gate). Cold-start delays and calibration
status are separate pre-bind gates (OPE-03).

**Verdict: fully functional** for the qualification gates.

## Stage 3 — Skills, certifications and training

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Skill scales work | `workerSkillFactor` (`workforce.ts:1127-1146`) | source-verified |
| Training +0.1, cap 2 | `trainWorker` (`labour-management.ts:514-541`), `MAX_WORKER_SKILL` (`:120`) | source-verified |
| Cert exam grants real cert | `attemptCertification` + `CERT_EXAM_IDS` (`workforce.ts:970-1124`) | source-verified |
| Specialty consumed | `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:241-262`) | source-verified |

Certs are persisted on `WorkerState.certifications`; a missing cert blocks spray in the scheduler
(not a warning). Training has a real cost (`TRAINING_COST_CENTS = 12_500`) and a persisted gain.

**Verdict: fully functional.**

## Stage 4 — Scheduling, capacity and fatigue

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Operator hours in capacity | `capacityResourcesForState` (`capacity.ts:326-389`) | source-verified |
| Fatigue accrual | `updateWorkerDay` / `dailyLaborCycle` (`labor-system.ts:133-165,749-753`) | source-verified |
| Nightly recovery (−12) | `nightFatigueAfterRecovery` (`labor-system.ts:99-109`) | source-verified |
| Exhausted removes availability | `workerAvailable` (`labor.ts:451-463`) | source-verified |
| Overtime 1.5×, settled once | `dailyLaborCycle` (`labor-system.ts:147-152`), `settleWorkerPay` (`:931-951`) | source-verified |
| Daily cap shared across orders | `withinOperatorDailyShiftCap` + `recordOperatorHoursWorked` (`labor.ts:523-580`) | source-verified |

`recordOperatorHoursWorked` accumulates each progressed order's hours against the day seam (it
skips only `W-owner`, `labor.ts:555`), so an operator cannot split work across orders to beat the
1.5× band. At Night `dailyLaborCycle` prices the whole booked day's overtime premium once.

**Verdict: fully functional**, with a coarse per-tick hours charge (OPE-02).
