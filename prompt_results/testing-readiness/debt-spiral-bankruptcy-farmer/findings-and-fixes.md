# Findings and fixes - debt-spiral / bankruptcy farmer

## 1. MEDIUM - Recovery path is undocumented on the agent surface

- Evidence: `src/farmbench/engine/scoring.ts#bankruptcyReason` (1777-1795) is stateless, `finance/lending-night.ts` resets `insolventDays` to 0 when NAV >= 0 (180-181), and `finance.ts` clears `defaultedLoanId` on loan close (886-915). The tools expose `repay_operating_line`, `refinance_loan`, `pay_off_lien` and `release_lien`, but no readout says "this is what clears the terminal reason".
- Impact: an agent that is one night from terminal cannot see the cure in `get_insolvency_status` beyond the payout/liquidation order.
- Fix: add a `curePath` field to `get_insolvency_status` data derived from the active reason (`repay_operating_line` for the line, `refinance_loan`/`pay_off_lien` for default, sell unpledged assets for negative cash) and name the enabling tool in the observation alert.

## 2. LOW - Two "insolvent" definitions can mislead reports

- Evidence: `src/farmbench/engine/fsa.ts#isInsolvent` (debt-to-asset threshold, `thresholdBps = 2000`) versus `bankruptcyReason`'s `insolvent` (three negative-NAV days, scoring.ts:1784).
- Impact: a farm can be FSA-insolvent while the run is not bankrupt, or the reverse. A report that says "insolvent" without naming which test is ambiguous.
- Fix: rename or qualify the readout fields (`fsaInsolvent` vs `terminalInsolventDays`), and document both in `lat.md/finance.md#Obligations, tax, and bankruptcy`.

## 3. INFO - Payoff-before-release ordering is intentional but easy to miss

- Evidence: `src/farmbench/tools/registry/finance-credit.ts` `pay_off_lien` (998) and `release_lien` (898); `lender.ts#lienSaleStatusForLot` reports `enablingTool` as `pay_off_lien` until a payoff posts, then `release_lien`.
- Impact: an agent that tries `release_lien` first gets a refusal; the two-step order is correct but only discoverable through the refusal.
- Fix: mention both steps in the refusal message (currently one enabling tool at a time) or in `get_credit_status`.

## Checks that held

- Credit products are closed and capped; micro-credit is capped at 500,000c and interest is once per 10 days.
- A pending disbursement blocks a duplicate request.
- Pledged collateral cannot be sold without payoff + release; all outlets share the query.
- Covenants evaluate on day 306 against published thresholds; review window and due day are constants.
- Overdraft distress is once per crop year; insolvent-day counters reset on recovery.
- Payable wall is shared by observation, `get_upcoming_obligations` and `project_cash_flow`.
- Night composer is ordered and once-keyed; covenant pass runs last.
- `bankruptcyReason` is one authority for dispatcher, snapshots and scoring; liquidation priority and debt discharge are explicit.
