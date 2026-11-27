# Stage 6 — Payroll, morale, retention

**Verdict:** Fully functional at the technical-support level (all seven gates pass structurally); economic viability of the stockperson specifically is not verifiable from source, and role-band validation is loose (SP-09).

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `pay_payroll`, `set_workers_comp`, `hire_worker`, `promote_worker`, `get_worker_performance` registered once | `registry/labor-payroll.ts:18,176`; `registry/labor.ts:94,435` | source-verified |
| Reachable | Pass | `pay_payroll` requires positive wages payable and cash; comp flag requires employed worker | `registry/labor-payroll.ts:26-49,196-219` | source-verified |
| Executed | Pass | Night accrues wages, enforces 7-day deadline, quotes penalty, posts comp claims; `pay_payroll` posts wages + premium | `labor-system.ts:865-1067`; `labor-payroll.ts:89-156` | source-verified |
| Effective | Pass | `payrollPenaltyCents` convex, `workersCompPremiumCents` 6% of covered pay, `moraleBand`/`resignationRisk` live, quits at morale<=15 | `labour-management.ts:731-752`; `crew-morale.ts:5-15`; `labor-system.ts:817-846` | source-verified |
| Observable + recoverable | Pass | `PAYROLL_NOW`, `WORKER_QUIT`, `WORKER_INJURY`, `WORKER_COMP_CLAIM` notices; `get_worker_performance` exposes band/risk | `labor-system.ts:792-845,953-1005`; `worker-performance.ts:296-331` | source-verified |
| Settled + durable | Pass | Ledger balanced (`labor`/`insurance` debits, `cash` credit); `finance.cashCents` from ledger; invariants reconcile | `labor-payroll.ts:89-155`; `ledger.ts:132`; `state/invariants.ts:89` | source-verified |
| Repeatable + economical | Partial | Payroll repeatable; no stockperson-specific cost/return evidence | `docs/reference/scripted-year-baseline.json`; SP-09 | committed-artifact + source-verified |

## Full trace

**Public tool / action + exact schema.** `pay_payroll` (`amountCents|amount_cents`, `dry_run` accepted in `labor` domain), `set_workers_comp` (`workerId`, `covered|workersComp|workers_comp`), `promote_worker`, `get_worker_performance` (`registry/labor-payroll.ts:18,176`; `registry/labor.ts:435`; `registry/labor-performance.ts:111`).

**Registration / availability predicate.** `laborPayrollToolEntries` at `registry.ts:171`, `laborPerformanceToolEntries` at `:172`, `laborToolEntries` at `:170`, each once. `labor` is a `DRY_RUN_DOMAINS` member (`registry.ts:198-209`).

**Handler.** `pay_payroll` validates amount against `wagesPayableCents`, computes covered share from seams, requires cash for wages+premium, posts two balanced entries, reduces payable (`registry/labor-payroll.ts:24-170`). `set_workers_comp` flips the seam flag (`:182-229`).

**Engine mutation.** Night `createLaborSystem` (`labor-system.ts:623`): `updateWorkerDay` (`:736`), morale drift from `jobSatisfaction` (`:742-761`), injury roll (`:777-812`), quit lottery at `morale <= QUIT_MORALE_FLOOR=15` using `resignationRisk` (`:817-846`), `settleWorkerPay` with failed-review withholding (`:861-885`), payroll due-day aging and quote (`:968-989,1006-1009`), comp claim posting (`:921-967`).

**Scheduler/Night caller.** `createLaborSystem` runs each tick; Night-only settlement branches on `clock.phase === 'night'` (`:631,658,727,777,920,993`). `payrollPenaltyNight` posts the quoted fine in finance (`finance/payroll-night.ts:19`).

**Persisted state + invariants.** `LabourState` (`labor.ts:59-72`) holds `wagesPayableCents`, due day, overdue days, assessed penalty; `WorkerState` holds morale, injury, resignation stamps and `lastSettledPayCents`/`withheldPayCents` (`labor.ts:19-56`). Ledger balance asserted every tick (`state/invariants.ts:89`).

**Observation / alert.** Notices listed in matrix; observation surfaces `readiness.crew` with morale/performance/payAccrued/payrollOverdue (`observe.ts:733-752`, `observe-views.ts:1917-1937`), and `Observation.cashFlow` payable wall (lat.md/finance.md:35).

**Ledger / NAV settlement.** Wages to `labor` expense, premium and claims to `insurance`, all cash-crediting (`labor-payroll.ts:89-123`; `labor-system.ts:935-963`); `scoreFarmRun` (`scoring.ts:813`) reads the same ledger/cash.

**Exact source symbols.** `labor.ts#WorkerState:19`, `#LabourState:59`, `#updateWorkerDay:82`, `#settleWorkerPay:125`, `#failedReviewWithholdingCents:169`, `#workerAvailable:191`; `labor-system.ts#createLaborSystem:623`, `#rollInjury:110`, `#runNightDomainPasses:583`; `labour-management.ts#payrollPenaltyCents:731`, `#workersCompPremiumCents:747`, `#workersCompClaimCents:759`, `#workersCompFarmCostCents:786`, `#hireWorker:21`; `crew-morale.ts#moraleBand:5`, `#resignationRisk:12`; `registry/labor-payroll.ts#laborPayrollToolEntries:14`; `finance/payroll-night.ts#payrollPenaltyNight:19`.

**Evidence class.** **source-verified** except the reference artifact, which is **committed-artifact** and does not exercise stockperson.

## Findings

`SP-09` (Low): wage band check ignores the role's published band. `SP-03` (High) affects withheld-pay recovery, traced in stage 5. See [findings-and-fixes.md](findings-and-fixes.md).
