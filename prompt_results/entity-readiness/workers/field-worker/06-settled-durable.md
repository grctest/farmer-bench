# Gate 6 — Settled and durable

**Verdict: Pass** [source-verified]. No runtime probe.

| Check | Current source reality | Symbol | Class |
|---|---|---|---|
| Cash/ledger post once | `pay_payroll` one wage debit + one comp premium debit; Night accrues payable once; same-day accrual draw-down prevents double bill | `labor-payroll.ts:113–168`; `labor-system.ts:963–967`, `labor-payroll.ts:149–168` | source-verified |
| Wages withheld/released once | `settleWorkerPay` sole settlement with `verify_task` sole review-flag writer | `labor.ts#settleWorkerPay:399–441`; `assertWithholdingReconciled:449–474` | source-verified |
| Invariants survive tick/phase/year | `assertStateInvariants` every tick; soil-test year stamps; payroll deadline/penalty fields preserved | `tick.ts:117`; `state/invariants.ts:682–696`; `labour-management.ts` deadline fields | source-verified |
| Scoring includes liabilities | `wagesPayableCents` in NAV scheduled payables | `scoring.ts:1583` | source-verified |
| Pending soil test durable across boundary | `availableAt.yearIndex` compared by absolute run day; record on `field.soilTests` | `soil-test.ts#soilTestResultAvailable:441–449`; `toAbsoluteRunDay` | source-verified |

See [stage-06](stage-06-payroll-morale-retention.md) and [stage-12](stage-12-economics-invariants-repeatability.md). No finding at this gate.
