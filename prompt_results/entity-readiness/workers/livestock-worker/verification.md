# Verification — livestock worker (`livestock` role)

## Method

Source-first audit of the current codebase. Read the non-test `lat.md/*.md` design docs (excluding `lat.md/tests/**`, `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md` first; then re-derived each stage from current source starting at the tool registry and following handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was searched for live callers. The prior report in this folder was treated as a historical lead only, not as evidence of current status.

## Evidence basis

- **Seed / ruleset / opening / horizon:** source-resolved run config `rulesetId = 'realism_v1'`, livestock detail `individual`, difficulty default `standard` (difficulty tier), canonical opening `standard` with no `state.labour` hands, 365-day / 4-phase / 1,460-tick horizon (`engine/run-config.ts`, `engine/scenario.ts`, `core/calendar.ts`, `engine/clock.ts`). The prior seed `farmbench-audit-livestock-01` is a **historical lead**; it was not replayed.
- **Evidence classes:** all six current findings are **source-verified** (current file/symbol reads). Resolved items and the prior ledger are **historical**. Nothing in this report is **runtime-probed**. Committed artifacts and `lat.md` prose are dated evidence, not proof of today's behavior.

## Checked (source-verified)

- Identity: `role: 'livestock'` accepted by `hire_worker`; band 1600–2800¢/hr keyed by `ROLE_WAGE_BAND.livestock → 'livestock'` band in `catalog/data/labour/labour.json`; caller wage outside band refused (`tools/registry/labor.ts:342-356,430-486`).
- Specialties: `WORKER_SPECIALTIES.milker/stockperson.minSkill = 0.5`; `setWorkerSpecialty` gate; `SKILL_REQUIRED_FOR_CARE_TASK`/`SPECIALTY_FOR_CARE_TASK`/`SPECIALTY_TASK_REQUIREMENTS`/`SPECIALTY_FOR_OPERATION.milking`; `FIELD_WORK_MIN_SKILL = 0.5`.
- Duties: all 11 duty kinds accepted by `isCareTask`; `setStandingDuty` and `runDutyRound` eligibility, cash, ledger and care stamp; `advanceStandingDuties` attendance, pay deduction, morale/reliability, `DutyCompletionRecord` statuses and `DUTY_*` notices.
- Welfare: 7-day bedding window in `careStatus`/`beddingStalenessPenaltyPerDay` applied nightly in `livestock-tick.ts:564-578`; welfare index reads the same care signal.
- Muster work: `night_check`/`lambing_watch` specs (critical, escalation below 0.8, 1.25 night premium), `planChore` gates and pay, `nightWorkExposure`/recovery consumption in `labor-system.ts`.
- Skills/certs/training: `train_worker` cost + gain; `attemptCertification` fee/pass/cooldown; `CERT_EXAM_IDS` (incl. `livestock_safety`, `vet_assistant`); `vet_assistant` gate in `runHealthDiagnostic` when a named worker is passed.
- Payroll/retention: `updateWorkerDay`, `settleWorkerPay`, `wagesPayableCents`, `pay_payroll` once-only semantics, `payrollPenaltyCents`, `workersCompPremiumCents`, `moraleBand`, `resignationRisk`, Night quit lottery.
- Safety/PPE: `rollInjury` (module-private, live via Night), `rollWorkerIllness`, `workerAvailable` injury/illness gates, `ppeHazardFactor`.
- Performance/review: `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `taskReviewScore`, `verifyTask`, `FOREMAN_TASK_ALLOWLIST` (`feeding_assist` in, vaccinate/vet not task kinds), `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
- Observation: `buildObservation` → `readiness[]`/`herdCare[]` fields, `standingDutyAlerts`, enabling-tool hints and non-destructive rejection codes.
- Durability/scoring: `assertStateInvariants`, `assertStandingDutiesState`, `assertWithholdingReconciled`, `assertLedgerBalanced`, `outstandingObligationsCents` wage liability, snapshot round-trip of standing keys.

## Not run (operator constraints)

- No `bun test`, full check chain, CI, or any test harness.
- No live model provider / LLM API call.
- No fixed-seed public-dispatcher probe (not authorized). **Runtime behavior was not re-probed**; source-derived arithmetic can prove the cost/settlement asymmetry in LW-01 and the exposure bookkeeping in LW-13, but cannot prove a seeded dispatcher path succeeds.
- No source, test, catalog, config or `lat.md/` file was modified. Only the ten report markdown files in this folder were written.

## Confidence and limitations

- The evidence is static. `rollInjury` is module-private (live only through `createLaborSystem`), and some gates are enforced in several maps (`SPECIALTY_FOR_OPERATION`, `SPECIALTY_FOR_CARE_TASK`, `SPECIALTY_TASK_REQUIREMENTS`) rather than one — see LW-16.
- LW-01 and LW-15 are derived from the absence of a `pay()`/`creditCareReserves()` call on the Night path while the same calls exist on the manual path; this is a source-level absence proof, not a measured cash delta.
- Economic viability is explicitly **not** established. No profitability figure is inferred from the scripted reference, one seed, or generic reference economics.
- The prompt's historical LW-02..LW-12 were not individually archived in the target folder; findings were re-derived from source and numbered LW-13 onward.
