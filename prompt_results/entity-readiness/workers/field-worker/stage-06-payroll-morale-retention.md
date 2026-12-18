# Stage 6 — Payroll, morale and retention

**Verdict: Fully functional** [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| `settleWorkerPay` pays `field` band once with overtime | `updateWorkerDay` computes regular pay + `overtimeMultiplier` premium; Night `settleWorkerPay` zeroes accrual once and returns `amountCents` | `labor.ts#updateWorkerDay:178–198`, `#settleWorkerPay:399–441`; `labor-system.ts:963–967` | source-verified |
| `payrollPenaltyCents` and `workersCompPremiumCents` apply | Compounding `(1+0.02)^days − 1` on overdue bill; 6% premium on payroll base; both used by Night/finance and `pay_payroll` | `labour-management.ts#payrollPenaltyCents:770–783`, `#workersCompPremiumCents:786–791`; `labor-payroll.ts:98–101` | source-verified |
| `moraleBand`/`resignationRisk` live | Bands step at 70/45/20; `resignationRisk = fatigue/100 + 0.25 if late`; night quit lottery uses it | `crew-morale.ts:6–16`; `labor-system.ts:881–909` | source-verified |
| Ramp inefficiency economically visible | 1.25×/1.5× hours raise accrued pay and reduce crew capacity; a new hand costs more per unit of work; overtime paid at 1.5× | `task-assignments.ts:1048–1075`; `scheduler/capacity.ts:353–371` | source-verified |
| `postLedgerEntry` posts wages once | `pay_payroll` debits `labor`, credits `cash` once per call, capped at `wagesPayableCents`, and draws down worker accrual so Night cannot re-bill | `tools/registry/labor-payroll.ts#pay_payroll.invoke:25–188` | source-verified |
| Unpaid wages in NAV | `wagesPayableCents` included as a scheduled payable in NAV | `scoring.ts:106,1551,1583` | source-verified |

## Complete trace

- **Public tool / schema:** `pay_payroll` (`labor`, `pay`, `M/A/E`) with `amountCents`, union-rep gate; `set_workers_comp`, `get_worker_performance`, `get_action_capacity`.
- **Registration / availability:** `laborPayrollToolEntries` single registration; no placeholder.
- **Handler / execution:** preflight `wagesPayable > 0`, amount within bill, union advice block, covered-share premium, cash check, two ledger postings, accrual draw-down, payroll deadline fields preserved while a balance remains.
- **Engine mutation:** `labour.wagesPayableCents`, `worker.payAccruedCents`, `worker.lastSettledPayCents`/`withheldPayCents`, ledger, cash.
- **Scheduler / Night caller:** `createLaborSystem` Night pass accrues wages, quotes late penalty, posts comp claims to insurance/cash; finance night applies the assessed penalty.
- **Persisted state / invariants:** payroll due day/overdue days/penalty assessed high-water mark preserved by roster and duty updates; withholding invariant `assertWithholdingReconciled`.
- **Observation / alert:** `payrollOverdueDays`, `payAccruedCents`, `withheldPayCents`, `lastSettledPayCents` on `CrewReadinessObservation`; notices name `verify_task` to release a review hold.
- **Ledger / NAV:** one `labor`/`cash` posting for wages, one `insurance`/`cash` for premium; unpaid wages are a NAV liability.
- **Evidence class:** source-verified.

## Notes / findings

None. Per-role bands, overtime multiplier, `orderHours = 0` at Night and same-day payroll accrual draw-down are confirmed fixed and not re-reported (see `findings-and-fixes.md#Resolved-since-prior-audit`).
