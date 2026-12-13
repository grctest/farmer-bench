# Stages 5-7 - Covenant check, remedy probe, settlement

Lens: does `checkLenderCovenants` evaluate live state and NAV, and does `covenantRemedy` debit cash rather than only emit a notice?

## Stage 5 - Covenant check

**What the code does.** `src/farmbench/engine/lender.ts#checkLenderCovenants`
(`lender.ts:1069-1147`):

- Early-returns before `COVENANT_CHECK_DAY = 306` (`lender.ts:98`, `:1074`).
- Evaluates `covenantResults(covenantInputsFromState(state, navCents))` on the live state and
  the NAV passed by the caller.
- Filters open breach markers for the current year, and if a year waiver exists only charges
  unpriced breaches (`:1090-1110`).

**Live caller.** `src/farmbench/engine/finance/lending-night.ts:168`
(`checkLenderCovenants(checked, clock, computeNav(checked).total)`) - every Night tick, on live
state and live NAV.

**Verdict.** Works: the check is live and state-derived.

**Timing gap (CL-06).** Breaches are reported by `get_lender_status` from day 1
(`finance.ts:1389-1398`), but nothing is priced until day 306, so an agent can be in breach for
~275 days with no fee, step-up or default - visible but consequence-free.

## Stage 6 - Remedy probe

**What the code does.** `covenantRemedy(breachCount)` (`lender.ts:541-560`) returns
`breached`, `waiverFeeCents = WAIVER_REQUEST_FEE_CENTS * count` (25,000 each, `:57`),
`rateStepUpPts` and `cureByDay`.

`checkLenderCovenants` calls it (`:1112`) and then:

1. Posts `professional_fees` debit / `cash` credit of the fee via `postLedgerEntry`
   (`lender.ts:1113-1126`) - a real balanced posting.
2. Sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`:1131-1136`).
3. Adds the step-up to `funds['lender_spread_step_up_pts']` (`:1140-1144`), which
   `lending-night.ts:74-88` adds to the line rate on the next interest accrual.
4. Records waiver, cure-by and breach markers and a `COVENANT_WAIVER` notice (`:1146-1166`).

**Verdict.** Works: the remedy moves cash and persists a rate step-up. It is not notice-only.

**Marker semantics (CL-03).** `COVENANT_COLLATERAL_SALE_MARKER` is written only when a sale is
*refused* by the lien guard (`markets.ts:758`, `leases.ts:1083`, `logistics.ts:1495`,
`machinery.ts:1512`, `markets-specialty.ts:960`). The covenant is named
`no_collateral_sale_without_consent`, so a blocked attempt - nothing sold - can still price a
waiver at day 306. Meanwhile the unguarded `sell_product` product-id branch writes no marker
even though it can sell pledged product lots (CL-01).

## Stage 7 - Settlement

The waiver fee settles through the ledger and the cash field, and the step-up settles through
the next interest accrual. `assertLedgerBalanced` runs inside `postLedgerEntry`
(`engine/ledger.ts:255`) and the invariant hub re-checks on every validated tick
(`engine/state/invariants.ts:1138`), so the fee cannot unbalance the books.

**Capex gap (CL-05).** `withCovenantCapex` (`engine/credit.ts:959-976`) has one caller,
`tools/registry/machinery.ts:1291`; structure and land-improvement purchases never add to
`capex_cents`, so the published cap can be exceeded without a breach.
