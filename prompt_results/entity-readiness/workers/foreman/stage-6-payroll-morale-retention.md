# Stage 6 — Payroll, morale, and retention

**Stage verdict:** Partially functional. Wages accrue at the hired band and settle once, penalties and comp premium are state-derived and posted by a single tool, and low morale produces a real seeded quit. `wagesPayableCents` is absent from NAV liabilities and the worker-level failed-review branch of `settleWorkerPay` is dead.

## What the stage must do

`settleWorkerPay` must pay the foreman at the hired wage band once, `payrollPenaltyCents` and `workersCompPremiumCents` must be applied, and `moraleBand`/`resignationRisk` must be live. Low morale or high resignation risk must produce a real quit/no-show risk, and `postLedgerEntry` must post wages once without duplicating across the Night pass.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `settleWorkerPay` zeroes `payAccruedCents`, records `lastSettledPayCents`, accrues to `wagesPayable` once at Night | `engine/labor.ts:125-167`; `labor-system.ts:861-869` | source-verified |
| Wage band honored: pay from `hourlyWageCents`, overtime ×1.5 | `labor.ts:86-101`; `tools/registry/labor.ts:170-189` | source-verified |
| `pay_payroll` posts `{labor debit, cash credit}` + comp premium `{insurance debit, cash credit}` once | `tools/registry/labor-payroll.ts:89-124` | source-verified |
| `payrollPenaltyCents` compounds and posts once via `payrollPenaltyNight` with `payrollPenaltyAssessedCents` guard | `labour-management.ts:731-744`; `finance/payroll-night.ts:100-143` | source-verified |
| `workersCompPremiumCents` derived from covered share of settled pay, not caller input | `labor-payroll.ts:54-80`; `labour-management.ts:747-752` | source-verified |
| `resignationRisk` drives a real seeded quit at morale ≤15 | `crew-morale.ts:12-15`; `labor-system.ts:817-846` | source-verified |
| `moraleBand` is live in `workerPerformanceReport` | `crew-morale.ts:5-10`; `worker-performance.ts:316-323` | source-verified |
| `wagesPayableCents` excluded from NAV liabilities | `scoring.ts:1015-1028` (`outstandingObligationsCents`) | source-verified |
| `WorkerState.reviewState` is never written; its `settleWorkerPay` branch is dead | `labor.ts:130-132`; caller scan (no writer) | source-verified |
| Runtime pay/quit settlement | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `pay_payroll` (domain `labor`, action `pay`, phase `M/A/E`, `tools/registry/labor-payroll.ts:15-24`): generated schema admits `amountCents`/`amount_cents`, `worker_id` and common keys (`input-schema-fallbacks.json` `pay_payroll`; COMMON at `input-schema-fallbacks.ts:422-443`). `set_workers_comp` (`:173-232`) admits `covered`/`workersComp`/`workers_comp`/`workersCompCovered`. `get_worker_performance` (`labor-performance.ts:108-146`) is read-only `phase:'*'`.

**Registration / availability predicate.** Single registrations (`registry.ts:432-441`). `pay_payroll` has no `available` predicate; its handler rejects when `labour === undefined || wagesPayableCents <= 0` with `VALIDATION_ERROR` (`labor-payroll.ts:26-33`). `set_workers_comp` rejects unknown/unemployed workers (`:196-208`). All are provider-visible (`registry.ts:520-522,586-599`).

**Handler.** `pay_payroll` bounds `amountCents` to `(0, wagesPayable]` (`:34-49`), computes covered share from `lastSettledPayCents` (`:54-80`), checks cash (`:82-88`), posts ledger lines (`:89-124`), and reduces `wagesPayableCents` by the paid amount (`:125-156`). `set_workers_comp` writes `workersCompCovered` on the seam (`:221-228`).

**Engine mutation.** Night `createLaborSystem.map` calls `settleWorkerPay(next, failedPayCents>0 ? failedPayCents : undefined)` (`labor-system.ts:861-869`), accumulates `wagesPayable` (`:869`), ages the payroll deadline and quotes (never posts) the penalty (`:968-1009`), and persists `labour` with `wagesPayableCents`, `payrollDueDay`, `payrollOverdueDays` (`:1036-1050`). `pay_payroll` then posts and reduces the payable.

**Scheduler / Night caller.** `createLaborSystem` runs every tick (`tick.ts:26-43,80-106`). `payrollPenaltyNight` runs in the fixed finance Night order (`finance-system.ts`; `finance-night.md:15`). `advanceDelegationNight` precedes payroll so failed reviews withhold before settlement (`labor-system.ts:674-699`). `runNightDomainPasses` advances reliability/performance before the wage write (`labor-system.ts:583-614`).

**Persisted state + invariants.** `LabourState` fields on `state.labour` (`labor.ts:59-72`). Ledger balance checked by `assertLedgerBalanced` (`ledger.ts:214`; `invariants.ts:698`), cash reconciled to ledger (hub check `invariants.ts:11`). Wage/comp amounts are safe integers (`labour-management.ts:731-752`, `labor-payroll.ts:39-49`). All pass source review.

**Observation / alert.** `PAYROLL_NOW` notice names `pay_payroll` (`labor-system.ts:993-1005`); `PAYROLL_LATE_PENALTY` notice quotes the compounding fine (`payroll-night.ts:143-154`). `get_upcoming_obligations` aggregates wages payable into the payable wall (`finance.md:35`). `readiness.crew` publishes `payAccruedCents`/`payrollOverdueDays` via `crewPayRampProjection` (`observe.ts:1830-1835`).

**Ledger / NAV settlement.** Wages post **only** through `pay_payroll` (`labor-payroll.ts:89-124`), so no double-post across the Night pass. Comp premium is priced from `lastSettledPayCents` of covered hands (`:62-80`). NAV carries `cash` (`scoring.ts:508`) and `outstandingObligationsCents` (`:1015-1028`) — the latter omits `wagesPayableCents` (FW-08). Withheld pay stays in `withheldPayCents` and never re-enters cash in source. All `source-verified`; none `runtime-probed`.

**Exact source symbols.** `settleWorkerPay` `labor.ts:125`; `failedReviewWithholdingCents` `:169`; `workerAvailable` `:191`; `pay_payroll` handler `tools/registry/labor-payroll.ts:24`; `payrollPenaltyCents` `labour-management.ts:731`; `workersCompPremiumCents` `:747`; `resignationRisk` `crew-morale.ts:12`; `moraleBand` `:5`; `payrollPenaltyNight` `finance/payroll-night.ts:19`; `outstandingObligationsCents` `scoring.ts:1015`. All `source-verified`.

## Gate detail

- **Exposed:** pass — three tools, one registration each, generated schemas admit all handler args.
- **Reachable:** pass — `pay_payroll` visible and guarded by positive payable; comp flag tool guarded by employment.
- **Executed:** pass — dispatcher validation/normalization reach real handlers; Night pass runs unconditionally.
- **Effective:** partial — wages/penalty/premium/quit are real; NAV understates unpaid wages (FW-08) and the worker-review withholding arm is dead (FW-09).
- **Observable and recoverable:** pass — payroll notices name enabling tools; rejection codes specific.
- **Settled and durable:** partial — ledger balanced and one-shot, but NAV liability gap (FW-08).
- **Repeatable and economical:** technical pass; economic Not verifiable — no foreman wage-return measurement and no probe.

## Findings touching this stage

FW-08 (Medium), FW-09 (Low). See `findings-and-fixes.md`.
