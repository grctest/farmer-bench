# Gate: Settled and durable

**Verdict: Partially settled.**

Settled:
- Wage liability accrues once per `flowerCutPostingKey` and settles at Night
  via `settleWorkerPay`; `pay_payroll` posts one balanced `postLedgerEntry`
  (debit `labor`, credit `cash`) and pays workers-comp premium separately.
- `payrollPenaltyNight` posts the overdue penalty via finance.
- `assertWithholdingReconciled` checks escrow on the delegation path.
- Postings persist on `extendedSystems.flowerCutLabour` and survive tick/phase
  boundaries; an invariant (`assertExtendedSubSeams`) validates the seam.
- `flowerEnterpriseBudget` reconciles postings + ledger labor lines into the
  cost stack.

Not settled:
- Owner labour accrues zero (`ownerLaborCostCents` = 0) — never reaches NAV or
  net margin (FCC-07).
- The per-cut hours/wage can be double- or over-booked (FCC-08, FCC-10), so
  the wage ledger is not a faithful record of the crew's work.
- The `ownerCrewFallback` path settles with no posting (FCC-13).

Evidence: source-verified.

