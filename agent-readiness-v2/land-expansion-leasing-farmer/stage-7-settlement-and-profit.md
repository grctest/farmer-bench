# Stage 7 — Settlement and profit

Rent/installments, term loans, property tax and notices settle before deadlines;
does a fixed-seed 365-day land-expansion year produce positive cash/NAV or
bankruptcy? Design intent lives in `lat.md/finance.md#Night settlement` and
`#Obligations, tax, and bankruptcy`, `lat.md/finance-night.md`,
`lat.md/scoring.md#NAV and outcomes` and `lat.md/state-model.md#NAV views`.

## Intended behavior

- Night finance runs fixed ordered subsystems (lifecycle, household, insurance,
  payroll, tax-audit, obligations, transfers, compliance, lending); subsystem
  order is part of run identity (`lat.md/finance.md#Night settlement`;
  `src/farmbench/engine/finance-system.ts#createFinanceSystem`;
  `lat.md/finance-night.md`).
- Unpaid obligations, accruals and tax feed both NAV and the bankruptcy gate;
  `get_upcoming_obligations`/`project_cash_flow` surface the payable wall and a
  high-severity alert when payables exceed cash
  (`lat.md/finance.md#Obligations, tax, and bankruptcy`;
  `src/farmbench/engine/observe.ts#buildObservation`).
- NAV is the single source of truth with holding/forced-liquidation bases;
  `scoreFarmRun` scores opening vs terminal and `bankruptcyReason` is the shared
  terminal-failure check (`lat.md/scoring.md#NAV and outcomes`;
  `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#bankruptcyReason`, `#isBankrupt`).

## What works now (verified)

- Automatic Night settlement covers every expansion obligation:
  `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls
  `leaseRentNight`, `machineryLeaseNight`, `propertyTaxNight`,
  `interestAccrualNight` and `covenantsNight` in fixed order. `leaseRentNight`
  charges installments on days 1/215
  (`src/farmbench/engine/finance/obligations-night.ts:277-320`); `propertyTaxNight`
  accrues land tax on owned acres; `settleDueCreditDisbursements`/
  `serviceDueTermLoans` book and repay debt (`src/farmbench/engine/finance.ts:323-488`).
- `get_upcoming_obligations`/`project_cash_flow` aggregate the real payable wall
  (`obligations-night.ts#upcomingObligationItems`), with state-derived shortfall
  and a high-severity alert in the observation
  (`src/farmbench/engine/observe.ts:821`).
- `bankruptcyReason`/`isBankrupt` gate snapshots, dispatcher and scoring;
  `endPhase` freezes the run on bankruptcy
  (`src/farmbench/engine/facade.ts#endPhase`).
- The fixed-seed 365-day run completes all 1460 ticks and scores. Re-run this
  session: `farmbench run --driver scripted_farm_year --seed 1` → outcome
  `completed`, opening NAV 27,486,000¢ → terminal NAV 21,936,166¢, cash
  3,385,662¢, forced-liquidation basis 21,525,100 → 15,752,590¢, `ticks:1460`,
  `rentCostsCents:900,000`, `debtCents:0`.

## What is broken or missing now

- **Still no profitable fixed-seed year and no profit floor (Blocker, LE-16).**
  Profit = 21,936,166 − 27,486,000 = **−5,549,834¢** (seeds 2/3 lose −5,007,120
  and −4,858,164 per `docs/reference/scripted-year-baseline.json`). Current probe:
  `harvestedCropLots:1`, `soldCropLots:0`, `rejectedCropLots:1`,
  `cropSaleRevenueCents:0`; all income is layer eggs (511,619¢). The current
  `src/farmbench/runner/scripted.ts:542-562` still calls `sell_spot` without
  `manage_storage dry_batch` or `scheduleHaul:true`, so the wet lot is rejected.
  **Note:** `agent-readiness/implementation-status.md:43-47` claims this grain-sale
  fix was applied and `soldCropLots:1`; that claim is not present in the current
  `scripted.ts` (no `dry_batch`/`scheduleHaul` call sites) and the regenerated
  baseline still reports `profitCents:-5549834`. Re-derived status: still open.
  There is no `expansion_farmer` driver that buys/leases, finances, farms and
  settles, and `scripts/check-reference-year.ts` enforces no profitability floor
  (`lat.md/validity-evidence.md`).
- **Term-loan debt / coop equity omitted from NAV breakdown (High, LE-06).**
  `getNavBreakdown.components` drops the explicit `coopEquity` line
  (`src/farmbench/tools/registry/observability.ts:789-803` vs
  `src/farmbench/engine/scoring.ts:26-39`); term-loan debt is folded into `debt`,
  so a leveraged expansion can see total debt but not reconcile a separate line.
- **Leased land is NAV-neutral except rent (Medium, by design).**
  `landMarketValueCents` skips non-owned parcels and future rent is not a NAV
  liability (`src/farmbench/engine/scoring.ts:482-507`), flattering a
  leasing-heavy expansion until rent posts.
- **Credit mechanics can still force bankruptcy (High, LE-03/LE-05).** Unwired
  underwriting lets an agent book an arbitrarily large loan; `checkLenderCovenants`
  is inert; the `'COVENANT'` default sentinel remains invariant-invalid
  (`src/farmbench/engine/lender.ts:663`); and same-night disbursement still runs
  after the maturity sweep (`src/farmbench/engine/finance/lending-night.ts:55-56`).
  A leveraged agent can be failed by mechanics, not strategy.
- **Auction losses become harness faults (High, LE-17).** A routine lost bid
  returns `HARNESS_ERROR` (confirmed probe, Stage 3), marking attempts non-rankable
  (`lat.md/scoring.md#Rankability and validity gates`).
- **Water purchase aborts the run (Blocker, LE-13).** The persona cannot buy water
  and reach settlement at all without the invariant crash in Stage 5.
- **Auction deadlines/acquisition notices missing (Medium, LE-07).** The agent has
  no in-briefing auction deadline and no acquisition notice, so deadline
  discipline rests on manual `get_land_auctions` polling.

## Exact fixes

1. **LE-16:** add `manage_storage dry_batch` + `sell_spot({scheduleHaul:true})` to
   the scripted evening block in `src/farmbench/runner/scripted.ts:542-562`; add
   an `expansion_farmer` deterministic driver that acquires/leases, finances,
   farms added acres and settles; add a `profitCents > 0` floor to
   `scripts/check-reference-year.ts` and regenerate the baseline. Verify:
   `--driver expansion_farmer --seed 1` reports `profitable:true`,
   `soldCropLots >= 1`, `cropSaleRevenueCents > 0`.
2. **LE-06:** add explicit `coopEquity`/`termLoanDebt` lines to
   `getNavBreakdown.components`; add `leasedLandUseValue` and
   `leaseRentObligationsCents(state)` to NAV/obligations. Verify reconciliation
   after booking a term loan and a lease.
3. Close LE-03/LE-05/LE-13/LE-17 (Stages 2, 5, 3) before relying on settlement
   for a leveraged strategy; re-run the fixed-seed baseline after each.
