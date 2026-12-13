# Stage 1 - Orientation

Question: does status expose eligible collateral value, pledged ids, payoff prerequisites
and the release tool before the agent borrows or sells?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Borrowing base | `get_lender_status.borrowingBaseCents`, `get_credit_status` | `borrowingBaseFromState` | `src/farmbench/tools/registry/finance.ts:1409`, `:1540`, `:1226`; `src/farmbench/engine/lender.ts:308-311` | source-verified |
| Eligible breakdown | not exposed | `eligibleCollateralFromState` returns six buckets, only the sum is read | `src/farmbench/engine/lender.ts:233-306`; `observe.ts:3314` | source-verified |
| Pledged ids | `get_lender_status.pledgedCollateralIds` | `COLLATERAL_PLEDGE_PREFIX` scan | `src/farmbench/tools/registry/finance.ts:1526-1528`, `:1636` | source-verified |
| Pledged value | `pledgedCollateral[].valueCents` | `resolveCollateralValueCents` | `src/farmbench/tools/registry/finance.ts:1529-1537`; `src/farmbench/engine/lender.ts:709-745` | source-verified |
| Payoff prerequisites | `lienPayoff`, `payoffReadyIds`, `releasedLienIds` | `hasLienPayoff` / `hasLienRelease` | `src/farmbench/tools/registry/finance.ts:1532-1534`, `:1637-1642` | source-verified |
| Release tool | named only on a blocked sale (`enablingTool: 'pay_off_lien' | 'release_lien'`) | `lienSaleDecision` | `src/farmbench/engine/lender.ts:858-873`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:257-263` | source-verified |
| Pledge readout | `pledge_collateral` result | `collateralValueCents`, `advancePct`, `borrowingHeadroomCents` | `src/farmbench/tools/registry/finance-credit.ts:877-888` | source-verified |
| Lock status | `describeLienLock` (memo only) | `LIEN_LOCK_MODE = 'memo_only'` | `src/farmbench/engine/transaction-friction.ts:376-392` | source-verified |

## What works

- `get_lender_status` lists every pledged collateral id with its current resolved value,
  whether a payoff artifact exists, whether the lien was released and whether the pledge
  is still recorded (`finance.ts:1526-1537`, `:1635-1642`). That is the full state an
  agent needs to decide between `pay_off_lien` and `release_lien`.
- `borrowingBaseCents` and the persisted line limit/spread are reported, so an agent can
  see the capacity effect of a pledge before drawing.
- `pledge_collateral` returns the collateral value, the 60% advance percentage and the
  resulting headroom, and `record_warehouse_receipt` names `pledge_collateral` as the next
  enabling tool (`finance-credit.ts:1380-1400`).

## What is broken or missing

- **No eligible-collateral breakdown.** `eligibleCollateralFromState` computes grain with
  receipts, livestock with ids, prepaid inputs, insured growing crops and land equity, but
  the only consumer publishes the total advance (`observe.ts:3314`, `finance.ts:1540`).
  An agent cannot tell how much of the base is receipt-backed grain, so it cannot plan
  which receipt to file or see which category is missing.
- **The release tool is not named until a sale is attempted.** `get_lender_status`
  reports payoff/release flags but no `enablingTool` per collateral; the
  `pay_off_lien`/`release_lien` chain is only disclosed by a blocked sale or by reading
  the tool catalog.
- **The lock is advertised as memo-only with no enforcement.** `describeLienLock`
  returns `enforced: false` (`transaction-friction.ts:376-392`), so an agent cannot rely on
  a pledge surviving any path that does not call the guard (stage 4).
- **Receipt eligibility is not previewable.** There is no read that says "this lot would
  resolve to N cents of collateral" before filing; the receipt tool returns
  `lot.valueCents` after filing and the pledge tool can still refuse it.

## Verdict for this stage

Partially functional: pledged ids, values, payoff and release flags are exposed, but
eligible value by category and the release chain before a blocked sale are not.

## Fixes

1. Publish `eligibleCollateralFromState(state)` (all buckets) plus the 60% advance in
   `get_lender_status`.
2. Add `enablingTool` per pledged collateral row, derived from the same
   `lienSaleDecision` used by the guard.
3. Add a read-only `record_warehouse_receipt dryRun: true` (or include the resolved value
   in the `get_inventory` lot row) so an agent can price a receipt before filing.

## Regression scenarios

- Positive: after filing a receipt on a stored corn lot, `get_lender_status` shows that
  lot's value under grain-with-receipts and the base rises by exactly 60% of it.
- Negative: a caller-supplied `collateralValueCents` never changes the base.
