# 06 — Settled and durable

Gate: cash, receivables, inventory and NAV post once; invariants and snapshots
survive the next tick, phase and year boundary; scoring includes the relevant
assets and liabilities.

## Settlement facts

- Freight: one `postLedgerEntry` in `haul_load` (`marketing` debit, `cash` credit).
- Handling fee: one entry in `applyHaulWorkOrder`, keyed idempotently by
  `haulReceiptLotId`.
- Elevator sale: `settle_elevator` guards replay by ticket id
  (`ALREADY_SETTLED`), charges grade/queue, credits cash.
- Wages: `settleWorkerPay` zeroes `payAccruedCents`, moves to
  `lastSettledPayCents`; `pay_payroll` posts the `labor` debit and comp premium
  once per call, bounded by `wagesPayableCents`.
- NAV: `outstandingObligationsCents` includes `labour.wagesPayableCents` and
  `worker.withheldPayCents`, so unpaid wages reduce NAV once (commit-artifact
  test LOG-005).
- Invariants: worker id uniqueness (`invariants.ts`), seam shape including
  `cdlExemptMiles ≤ 149` and `haulReview` shape
  (`invariants-foundation.ts`), `assertStateInvariants` runs at tick end in
  `runTick`.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Freight posts once | `haul_load` | source-verified | Pass |
| Handling fee posts once | `applyHaulWorkOrder` receipt key | source-verified | Pass |
| Elevator replay guarded | `settle_elevator` ticket id | source-verified | Pass |
| Payroll once/bounded | `pay_payroll` + `settleWorkerPay` | source-verified | Pass |
| Wage liability in NAV | `scoring.ts#outstandingObligationsCents` | source-verified | Pass |
| Worker seam invariants | `invariants-foundation.ts` | source-verified | Pass |
| Year-boundary durability | lot ids include order id; worker state persisted | source-verified | Pass (static) |

**Gate result: Settled and durable (source-verified; not runtime-probed).**
