# Stage 5 - Release and settlement

Question: does a posted payoff authorise release, after which exactly one sale settles cash and
the NAV bucket changes accordingly?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Payoff artifact | `pay_off_lien` | `lender_payoff:<collateralId>`; pays operating line balance | `src/farmbench/tools/registry/finance-credit.ts:955`; `src/farmbench/engine/lender.ts:700` |
| Payoff when line is zero | same | records artifact with `payoffCents: 0` | `src/farmbench/tools/registry/finance-credit.ts:995` |
| Release | `release_lien` | requires pledge + payoff, writes `lien_release:<id>` | `src/farmbench/tools/registry/finance-credit.ts:863`; `src/farmbench/engine/lender.ts:767` |
| Release alias | `record_lien_release` | same handler | `src/farmbench/tools/registry/finance-credit.ts:1351` |
| Funds rebuild | both handlers | `deriveCollateralFunds` drops released value | `src/farmbench/engine/lender.ts:746` |
| NAV | `computeNav` | pledged assets carry the same value (lien-agnostic, LC-16) | `lat.md/scoring.md#NAV and outcomes` |
| Sale after release | `sell_spot` | guard passes, one balanced sale posting | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:216` |

## What works

- Release is properly gated: no pledge -> `NOT_PLEDGED`; no payoff artifact -> `PAYOFF_REQUIRED`
  with `enablingTool: 'pay_off_lien'`; successful release is idempotent.
- After release the sale guard passes, and the sale posts one balanced ledger entry and reduces
  inventory (the spot settlement path).

## What is broken or missing

- **`pay_off_lien` is not collateral-scoped.** It pays the entire `operating_loan` balance to
  release one collateral, and when that balance is zero it still records a payoff artifact
  (`finance-credit.ts:990-1012`). A pledged lot can therefore be released for free while other
  secured debt (term loans, accrued interest) remains, and the next pledge gets another free artifact.
- **NAV does not change on release.** Scoring is intentionally lien-agnostic (LC-16), so a
  pledged asset has the same NAV as a released one. The prompt's expected "NAV bucket changes
  accordingly" is not implemented; only an actual sale changes NAV (inventory -> cash).
- Settlement is a single sale path; there is no "exactly one" marker needed because the lot is
  removed from inventory. A replay after a successful sale fails at `NO_SUCH_LOT` in the engine.

## Fixes

- Tie payoff and release to the debt secured by that collateral (or at least require a positive
  secured balance / per-collateral payoff record) and never stamp a payoff artifact for free.
- If audit needs to see collateral status in NAV, add an explicit memo bucket that is excluded
  from the totals, and document that liens do not change holding NAV.
- Add a regression: pledge -> sell is refused; payoff -> release -> sell succeeds once; replay fails.
