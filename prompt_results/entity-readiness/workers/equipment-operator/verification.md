# Equipment operator — verification record (re-run 2026-11-28)

## What was verified

- Direct reads at HEAD `b22a8a34` of `labor.ts`, `labor-system.ts`, `labour-management.ts`, `labour-ramp.ts`, `workforce.ts`, `crew-morale.ts`, `worker-performance.ts`, `task-assignments.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `machinery-system.ts`, `observe.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`, `tools/registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `workforce.ts`, `delegation.ts`, `field-work.ts`, `machinery-configure.ts`, `tools/registry.ts`, `runner/tool-validation.ts`, `lat.md/machinery-labor.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md`.
- Exact symbols/lines for `WorkerState`, `workerAvailable`, `updateWorkerDay`, `settleWorkerPay`, `OWNER_OPERATOR_BANDS`, `withinOperatorDailyShiftCap`, `ROLE_WAGE_BAND`, `hireWorker`, `hireMarketCandidate`, `trainWorker`, `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6`, `CERT_EXAM_IDS`, `attemptCertification`, `operatorQualifiedForOperation`, `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION`, `HAUL_MIN_SKILL`, `OPERATOR_EXHAUSTED`, `noShowProbFor`, `moraleBand`, `resignationRisk`, and single tool registrations.
- Git diffs for commits `d65e9624` and `b22a8a34` confirming the OPE-02/OPE-03 fixes.

## What was NOT verified

- No `bun test`, no `lat check`, no full check chain, no public-dispatcher invocation, no live model provider, no fixed-seed 365-day run.
- No runtime proof that the fixed overtime/description paths behave as intended through the dispatcher; no runtime proof of cert exams, haul gates or year-boundary persistence.
- Prior audit folders are **historical** only.

## Evidence classification

| Class | Used for |
|---|---|
| source-verified | All stage claims and symbol citations (direct reads, 2026-11-28) |
| committed-artifact | Commits `d65e9624` / `b22a8a34` as dated evidence of OPE-02/OPE-03 fixes, not runtime proof |
| runtime-probed | None |
| historical | Pre-existing `prompt_results/entity-readiness/**`, not used for status |

## Verdict reconciliation

Overall **Partially functional**: both original engine-level defects are source-fixed; remaining findings are Low-severity doc/citation drift, and economics/durability were not runtime-established, so no runtime success or entity profitability is claimed.
