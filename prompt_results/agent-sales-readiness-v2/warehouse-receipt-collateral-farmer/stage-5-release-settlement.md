# Stage 5 - Release and settlement

Question: does a posted payoff authorise release, after which exactly one sale settles
cash and the NAV bucket changes accordingly?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Payoff artifact | `pay_off_lien` | `lender_payoff:<collateralId>` | `src/farmbench/engine/lender.ts:573-574`, `:684-707`; `src/farmbench/tools/registry/finance-credit.ts:995-1119` | source-verified |
| Payoff amount | `pay_off_lien` | operating-loan ledger balance, cash required | `src/farmbench/tools/registry/finance-credit.ts:1036-1096` | source-verified |
| Zero-debt payoff | `pay_off_lien` | records the artifact with `payoffCents: 0` | `src/farmbench/tools/registry/finance-credit.ts:1044-1061` | source-verified |
| Release gate | `release_lien` | requires pledge + payoff marker | `src/farmbench/tools/registry/finance-credit.ts:912-937`; `src/farmbench/engine/lender.ts:797-815` | source-verified |
| Release marker | `release_lien` | `lien_release:<collateralId>` | `src/farmbench/engine/lender.ts:570-571`, `:814` | source-verified |
| Headroom after release | derivation | released ids skipped | `src/farmbench/engine/lender.ts:786-793`; `src/farmbench/engine/credit.ts:841-846` | source-verified |
| One sale, one cash posting | `sellSpotLot` | lot decrement + balanced posting | `src/farmbench/engine/markets.ts:826-870`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:752-785` | source-verified |
| NAV treatment | `computeNav` | liens agnostic; asset stays in inventory bucket | `src/farmbench/engine/scoring.ts:1-15`, `:1063-1068` | source-verified |
| Insolvency priority | `insolvencyRecovery` | no pledge/lien branch | `src/farmbench/engine/fsa.ts` (grep: no `pledge`/`collateral`) | source-verified |

## What works

- Release requires both the pledge marker and a payoff artifact; a bare release argument cannot be passed through any tool.
- A sale of a released lot settles once: the handler prices and settles the same lot id, and inventory/cash post through the standard ledger path.
- NAV intentionally treats liens as recovery-priority only, so a pledge never double-counts the asset; the released lot remains in the inventory bucket at par (holding basis) and 0.85 (forced basis).

## What is broken or missing

- **The release is not gated on the debt being currently paid.** `pay_off_lien` clears the operating loan and stamps a permanent artifact; `release_lien` only checks the stamp. An agent can borrow, pay off, **re-borrow** (the pledge headroom still counts because no release was recorded), then release and sell. The operating debt is outstanding while its collateral leaves the farm. `release_lien` never re-reads `operating_loan`.
- **The payoff artifact is free when the operating line is zero**, and the pledge is not tied to any loan: `pledge_collateral` accepts `loanId` but only echoes it in the response/notice (`finance-credit.ts:795-804`, `:878-887`); it is never persisted. A pledge made to support a term loan can be released by paying zero on the operating line.
- **One payoff releases every collateral id.** After the first `pay_off_lien` clears the line, each further collateral id gets a zero-payoff artifact and can be released without further payment (`finance-credit.ts:1044-1061`).
- **No NAV or recovery consequence for a vanished pledge.** Because NAV is lien-agnostic (`scoring.ts:1-15`) and `insolvencyRecovery` has no pledge branch (`fsa.ts`), a released-and-sold lot leaves cash while the lender has no recorded priority - the comment "handled by insolvencyRecovery" is not implemented.
- **No settlement of the pledge on sale.** Selling a released lot does not remove the pledge/release markers; the markers remain in `applications` forever and `get_lender_status` keeps listing released ids.

## Verdict for this stage

Partially functional: payoff -> release -> sale works and posts once, but the release is a historical stamp rather than a check on current debt, and one payoff releases all pledges.

## Fixes

1. In `release_lien`, require the operating line (and any loan the pledge names) to be zero *now*, or store the pledged loan id and check that loan's balance at release.
2. Persist the `loanId` on the pledge marker and require its payoff, not any payoff.
3. Scope the payoff artifact to a debt/amount, and re-verify at release.
4. On release/sale, retire the pledge marker and reconcile `pledgedCollateralIds` so status reflects live liens.
5. Either implement pledged-collateral priority in `insolvencyRecovery` or correct the NAV comment.

## Regression scenarios

- Positive: pledge -> borrow -> repay -> release -> sale posts cash once and the pledge no longer appears as active.
- Negative: pledge -> borrow -> repay -> re-borrow -> attempt release: refused while the operating loan is non-zero.
- Negative: a second collateral id cannot be released without its own payoff after the line is paid.
