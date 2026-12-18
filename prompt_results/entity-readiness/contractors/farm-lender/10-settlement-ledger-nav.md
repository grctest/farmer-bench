# Stage 10 - Settlement, ledger and NAV

**Contract:** fees, spreads, waiver charges and guarantee costs post once through `postLedgerEntry`; cash and NAV reflect them at the same tick; liabilities and liens are counted by `scoreFarmRun`; state survives `runTick` and the year boundary without double-posting.

**Verdict:** Pass (with the returned-payment caveat recorded under LEND-12).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| One posting authority | every lender money movement goes through `src/farmbench/engine/ledger.ts#postLedgerEntry` (waiver fee, guarantee fee, returned-payment fee, reinstatement fee, payoff) - no handler writes a cash field without a posting | source-verified |
| Balanced entries | `postLedgerEntry` rejects unbalanced postings and requires a closed period not to be re-posted at or before its watermark | source-verified |
| Cash updated at the same tick | each caller recomputes `finance.cashCents = accountBalanceCents(ledger,'cash')` in the same returned state | source-verified |
| Once per event | guarantee fee guarded by `guarantee_fee_paid:<scheduledId>`; reinstatement by `supplier_payment_reinstated:*`; waiver by per-covenant waiver markers; payoff by `lender_payoff:<id>` | source-verified |
| Not once | `record_returned_payment` posts the 3,500 fee on every call (LEND-12) | source-verified |
| Liabilities in NAV | `src/farmbench/engine/scoring.ts#computeNav`'s raw sums include `debt` (`finance.debtCents + term loans`) and `obligations` (`outstandingObligationsCents` + compliance liability), lines 829-877 | source-verified |
| Liens in NAV | pledged assets are not re-marked; `lat.md/scoring.md` records LC-16 ("scoring is intentionally lien-agnostic"), with lien recovery only in `terminalSettlementPayout` via `fsa.ts#insolvencyRecovery` | committed-artifact + source-verified |
| Pledged lot measured once | `credit.ts#pledgedCollateralValueCents` only raises line headroom, never a NAV asset | source-verified |
| Survives `runTick` | the finance Night pass returns ordinary `FarmState` replacements; `runTick` re-runs `assertStateInvariants`; nothing in the lender path mutates in place | source-verified |
| Year boundary | package docs and breach markers are year-stamped; capex resets on day 1 (`lending-night.ts` lines 155-164); `lender_spread_step_up_pts` deliberately persists until a breach-free check | source-verified |
| No double-posting found | waiver, guarantee, reinstatement and payoff each have markers; the only repeat is the returned-payment fee | source-verified |

## Trace

- **Public tool/action and exact schema:** all credit mutations; `get_lender_status`, `get_nav_breakdown`.
- **Registration and availability predicate:** unconditional.
- **Handler:** `finance-credit.ts`, `finance.ts`.
- **Engine mutation:** `postLedgerEntry` + `accountBalanceCents`; `checkLenderCovenants`; `pay_off_lien`.
- **Scheduler/Night caller:** `covenantsNight`, `interestAccrualNight`.
- **Persisted state and invariants:** ledger postings with monotonic `POST-` ids; `finance.cashCents`; `programsState.applications`/`funds`; `assertStateInvariants` requires ledger cash == `finance.cashCents` and term loans to match the `term_loan` account.
- **Observation/alert:** `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, notices.
- **Ledger/NAV settlement:** the above.
- **Exact source symbol:** `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`/`#computeNav`.
- **Evidence class:** source-verified.

## Assessment

Fees and liabilities post once per event through the single ledger authority, and NAV sees the same tick's cash and debt. Liens are deliberately excluded from NAV (the pledge does not mint or destroy value), with recovery priority handled only at terminal settlement - a documented design decision that contradicts a literal reading of "liens are counted by scoreFarmRun". The one settlement weakness is the unguarded returned-payment fee.

## Findings

- LEND-12 (returned payment repeatable).
