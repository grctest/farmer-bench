# 83 / Stage 7 — Profit and repeatability

## Repeatability (source-level)

- **Second annual cycle:** filing uniqueness, obligations, and unfiled
  markers are all keyed by `yearIndex` (`labour-compliance.ts:273-280,401`;
  `payroll-night.ts:35`), so year 2 filings/obligations are fresh.
  `penalizedYears` is per-record (a year-2 late filing is a new record).
- **PPE persistence:** stock is never consumed or expired in any caller read
  (`ppeHazardFactor`, `sprayPPEStocked` read `quantity` only as presence —
  Stage 4/F3). One purchase protects all years; repeatability is trivially
  satisfied, at the cost of the quantity fiction.
- **Payroll cycles:** Night accrual → payable → `pay_payroll` → due stamps
  cleared at zero (Stage 5) is repeatable; assessed-penalty stamp prevents
  reposting within a bill.
- **Record-cap horizon:** 30 filings/session cap (`MAX_LABOUR_FILINGS`)
  vs 3 filings/year ⇒ 10 years of filings fit; not a 365-day blocker.
  PPE lines cap 12 with 6 profiles — top-ups after reaching 12 lines are
  blocked by the merge-order bug (F3, Low part).

## Settlement / NAV trace

- Filing/PPE penalties and purchases post `fines`/`equipment` debits with
  cash credit and re-sync `finance.cashCents` from the ledger
  (`accountBalanceCents`) in every engine path read.
- Wages payable enter scoring as a liability (`engine/scoring.ts:1308`
  grep-verified: scheduled payables plus unpaid `labour.wagesPayableCents`).
- Injury comp claims post at Night in the labour snapshot (Stage 4/5
  callers); premium is charged at payroll time. Penalty cash therefore
  reaches both cash and NAV, subject to F1/F2 amount errors.

## Economic verdict: Not verifiable

No fixed-seed persona run was executed or found in evidence. Source-derived
costs the persona can actually minimise: on-time filing penalties are
avoidable entirely (due days are clock-derived and visible, Stage 1);
PPE/test costs are small fixed sums (900–6,500c/line); payroll penalties are
avoidable by paying within 7 days. Whether a penalty-free season is
*profitable* depends on the rest of the farm, which is out of scope and
unprobed — the generic reference driver (`README.md`, seeds 1–3 negative,
**committed-artifact**) proves nothing about this persona.

## Stage verdict: Not verifiable (runtime) / Partial (source)

The compliance cycle repeats cleanly source-wise; persona profitability is
unproven and F1/F2 can make a "clean" agent pay wrong amounts.
