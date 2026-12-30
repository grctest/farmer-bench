# Stage 5 — Release and settlement

## Question

Does a posted payoff authorise release, after which exactly one sale settles
cash and the NAV bucket changes accordingly?

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1).
- Outcome: **Works, with one precondition friction.**

## What works

- **A premature release is refused.** Calling `release_lien` before any payoff
  returned `PAYOFF_REQUIRED` with `enablingTool: 'pay_off_lien'`
  (`probe-collateral-loop.seed1.out`). `release_lien`
  (`src/farmbench/tools/registry/finance-credit.ts:1088`) refuses when the
  secured loan still carries a balance or when `hasLienPayoff` is false
  (`lender.ts:867` is the only writer of `lender_payoff:<id>`).
- **Payoff authorises release.** `pay_off_lien` posts the operating-line payoff
  through the ledger (`postLedgerEntry`, `finance-credit.ts:1350`) and records
  `lender_payoff:<collateralId>`; `release_lien` then records
  `lien_release:<collateralId>` and emits the `LIEN_RELEASED` notice.
- **Exactly one settlement moves cash and the NAV bucket.** After release,
  `sell_spot` sold 100 bu and settled:
  - `cashCents` 10,000,000 → 10,045,885 (delta 45,885c),
  - lot `quantity` 1,000 → 900, `valueCents` 460,000 → 414,000,
  - `navCents` 22,597,700 → 22,597,585, i.e. the 115c transaction-friction
    cost only (`probe-collateral-loop.seed1.out`).
  The NAV bucket moved from inventory to cash once; re-selling the same
  release is impossible because the release marker is consumed and the lot is
  decremented (`sellSpotLot`).
- `computeNav` is intentionally lien-agnostic
  (`lat.md/scoring.md:13`: "pledged assets carry the same value in both
  bases"), and the probe confirms pledging alone left `navCents` unchanged
  (22,597,700 before and after pledge) — collateral is not a second NAV asset.

## What is broken or missing

- **One pledge cannot be released without repaying the whole operating line.**
  `pay_off_lien` sets `payoffCents = accountBalanceCents(state.ledger,
  'operating_loan')` (`finance-credit.ts:1310`). If the farm has a 5,000,000c
  operating line and only wants to release a 460,000c grain lot, it must first
  find cash for the full operating principal. There is no per-lot partial
  release. In a 365-day season this can lock a pledged lot out of the cash path
  until harvest proceeds pay the whole line — the practical blocker for a
  "pledge to bridge cash, sell when price rises" strategy.
- **`pay_off_lien` does not touch term-loan interest.** The comment is explicit
  that accrued interest and term loans stay outstanding, so a lien can clear
  while `debtCents` / NAV still carries the remaining interest. That is honest
  accounting, but the agent should see `remainingDebtCents` in the release
  response (it does in the payoff response, not in the release response).

## Fix

- Add a per-collateral partial release: allow `pay_off_lien` to accept an
  `amountCents` equal to `collateralValueCents × advancePct` (the released
  headroom) so one lot can be unpledged without retiring the whole line; debit
  the same amount from the operating loan. Keep the full-payoff path as the
  default when no amount is given.
- Echo `remainingDebtCents` in the `release_lien` OK payload
  (`finance-credit.ts:1170`) so the agent sees the surviving debt after release.

