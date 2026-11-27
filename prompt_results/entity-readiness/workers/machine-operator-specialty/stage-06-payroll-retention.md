# Stage 6 — Payroll, morale and retention

**Gate result: Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.**

Wages accrue from hours/duty, settle once to `wagesPayableCents` at Night, and post to the ledger exactly once through `pay_payroll`; morale, reliability and resignation risk respond to work and late pay. The role-specific gaps are the caller-supplied hire skill (`F-07`) and the `W-owner` id collision (`F-05`), both of which let an agent fabricate or corrupt the worker identity whose pay history is being reconciled. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `pay_payroll` (`tools/registry/labor-payroll.ts:18`) | `labor`, `M/A/E` | `laborPayrollToolEntries` at `registry.ts:171` | `amountCents`/`amount_cents` bounded to `1..wagesPayable`; `postLedgerEntry` twice at most (wages + comp premium) |
| `hire_worker` (`tools/registry/labor.ts:94`) | `labor` | `available: externalLaborAllowed` | caller `workerId`, `skill`, `reliabilityScore`, wage, shift, certs |
| `get_worker_performance` (`labor-performance.ts:111`), `coach_worker` (`labor-performance.ts:23`), `warn_worker` | `labor` | labor-performance group | generated fallback with `workerId`, `coachingNote`, etc. |
| `get_hire_market` (`labor.ts:534`) | `labor`, read-only | labor group | `index` selects a seeded candidate |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Wages accrue from regular + overtime hours | `engine/labor.ts:82-102` (`updateWorkerDay`) | source-verified |
| Night settlement moves accrued pay to `wagesPayableCents`, zeroing `payAccruedCents`, withheld pay observable | `engine/labor.ts:125-167` (`settleWorkerPay`, `CRITICAL_TASK_REVIEW_FAILED` notice); `engine/labor-system.ts:865-869` | source-verified |
| `pay_payroll` posts wages once and reduces the payable | `tools/registry/labor-payroll.ts:89-131` (`postLedgerEntry`, `remaining = wagesPayable - amountCents`) | source-verified |
| Pay reconciles with duty assignments | duty rounds post care cost and credit ledger, while pay accrues from shift hours + duty hours (`workforce.ts:262-268`; `labor-system.ts:632-647,736-745`) | source-verified |
| Morale/reliability/retention respond to work and late pay | `engine/crew-morale.ts:5-15` (`moraleBand`, `resignationRisk`); `labor-system.ts:827`; `worker-performance.ts:319-320` | source-verified |
| Resignation/quit outcome observable rather than silent | `labor-system.ts:827-848` (worker rest seam + notice path) | source-verified |
| Worker id uniqueness only checked against existing workers at hire; `W-owner` not reserved | `tools/registry/labor.ts:324-342`; `engine/state/invariants.ts:787-844` | source-verified |
| `hireMarketCandidate` draws seeded skill/hire cost | `engine/labour-management.ts:672`; `tools/registry/labor.ts:150-162` | source-verified |
| Firing/rehiring yields a fresh seam | `hire_worker` → `upsertWorkerSeam` (`labor.ts:347-360`); no skill/history copy from a fired worker | source-verified |

## Full trace

1. **Public action:** `hire_worker` / `hire_market` → `get_hire_market`; `pay_payroll`; `coach_worker` / `warn_worker`; `get_worker_performance`.
2. **Registration/availability:** labor group (non-placeholder); `hire_worker` availability predicate `externalLaborAllowed` (`labour-management.ts:128`).
3. **Validation/normalization:** generated closed schemas; wage bounded to catalogue bands (`labor.ts:175-189`), reliability 0.6..0.98 (`:235-245`), no-show 0..0.4 (`:246-259`).
4. **Handler:** `hire_worker` builds `WorkerState` (`:324-337`), checks duplicate id (`:338-342`), posts hiring cost (`:361-377`), upserts seam; `pay_payroll` posts wages + comp premium and decrements payable (`labor-payroll.ts:26-147`).
5. **Engine mutation:** `labour.workers`, `workerSeams`, `wagesPayableCents`, `worker.morale`, `payAccruedCents`, `withheldPayCents`, `ledger`.
6. **Scheduler / Night caller:** `createLaborSystem` (`labor-system.ts:623`) advances hours/fatigue/injury (`:696-848`), calls `settleWorkerPay` (`:865`), tracks payroll deadline/penalty (`:968-1007`), then `runNightDomainPasses` (`:583`) advances performance/standing duties/compliance.
7. **Persisted state + invariants:** `assertWorkerSeams` (`invariants-foundation.ts:390`); `assertStateInvariants` enforces ledger cash = `finance.cashCents`; payroll deadline stamps are bounded optional fields on `LabourState` (`labor.ts:58-72`).
8. **Observation / alert:** unpaid payroll notice names `pay_payroll` (`labor-system.ts:993-1007`); `get_worker_performance` exposes morale band, resignation risk, reliability/performance/delegation scores; `get_labour_compliance_status` exposes filings/PPE.
9. **Ledger / NAV settlement:** wages `labor`/`cash`, comp premium `insurance`/`cash`, late fines `fines`/`cash` (`labor-payroll.ts`, `finance/payroll-night.ts`); cash and receivables are scored by `scoreFarmRun` (`scoring.ts#computeNav`). A fired worker's accrued pay remains payable (`labor.ts:37-39`).

## Gaps carried to `findings-and-fixes.md`

- `F-07` — `skill` at hire is caller-declared (default 1), so a nominal high-skill operator can be bought without a market draw.
- `F-05` — `workerId: 'W-owner'` is accepted at first hire and is not caught by the canonical uniqueness assertion.
- `F-06` (carried) — PPE/filing consequences live in the Night injury/compliance rolls, not in this role's pay or work-order outcome.
