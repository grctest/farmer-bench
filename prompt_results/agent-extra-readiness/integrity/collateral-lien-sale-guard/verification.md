# Verification - collateral lien sale guard

## What was verified

- `lienSaleGuard` has live callers in grain, livestock, machinery, auctions, structures, leases, manure, diversification, specialty markets and marketing contracts (stage 3 table; `src/farmbench/engine/lender.ts:815`).
- Blocked sales return `SALE_REQUIRES_LIEN_RELEASE` before any posting (e.g. `src/farmbench/tools/registry/markets.ts:699-705`).
- `checkLenderCovenants` is called from Night with live NAV (`src/farmbench/engine/finance/lending-night.ts:178`).
- `covenantRemedy` is honoured by a balanced ledger posting and a cash update (`src/farmbench/engine/lender.ts:1016-1039`), and the step-up feeds the interest rate (`src/farmbench/engine/finance/lending-night.ts:79-98`).
- Pledge/release/payoff are real dispatcher tools (`src/farmbench/tools/registry/finance-credit.ts:747`, `:863`, `:955`).
- Committed specs: `tests/unit/engine/p1-lien-covenants.test.ts`, `tests/collateral-receipt.test.ts`.

## What was not verified

- No fixed-seed 365-day dispatcher run; no `bun test`; no check chain; no provider; no lat CLI. Runtime **not re-probed**.
- No committed assertion of the waiver-fee cash delta or of marker clearing; those are source-verified only.
- Exhaustive coverage of every sale outlet was not proven; the inspected set all guard.

## Queries used

- `grep "lienSaleGuard|checkLenderCovenants|covenantRemedy"` over `src/farmbench` (`*.ts`)
- `grep "pledge_collateral|release_lien|recordCollateralPledge|recordLienRelease|pay_off_lien"` over `src/farmbench`
- `grep "collateral_sold_without_consent|lender_spread_step_up_pts|withCovenantMarker|COVENANT_COLLATERAL_SALE_MARKER"` over `src/farmbench`
- `grep "Lender covenants and collateral|lienSaleGuard|covenantRemedy|checkLenderCovenants"` over `lat.md` (`*.md`)
- glob `tests/**/*lender*`, `tests/**/*lien*`, `tests/**/*collateral*`

## Evidence summary

| Finding | Severity | Evidence |
| --- | --- | --- |
| F14-1 permanent marker | Medium | source-verified |
| F14-2 inconsistent marker writes | Low | source-verified |
| F14-3 memo-only lock | Low | source-verified |

Core loop: **works** (blocking + cash-moving remedy). The suspected dead seam was disproved.

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

- **Re-verified against current source**: `lienSaleGuard` callers (`markets.ts:176,695,929`, `market-channels.ts:742`, `machinery.ts:1471`, `machinery-auction.ts:177,412`, `structures.ts:176`, `leases.ts:1008`, `manure.ts:86`, `diversification.ts:89`, `markets-tool-sell-spot.ts:231`, `marketing-contracts.ts:1129`, `market-system.ts:1425`, `perennial-blocks.ts:1058`, `crop-animal-expansion.ts:674`); the covenant input read (`lender.ts:957-959`); the breach/waiver/reset/write path (`lender.ts:972-1118`); the marker helpers (`credit.ts:937-956`); release/payoff tools (`finance-credit.ts:863-1065`); the memo-only lock (`transaction-friction.ts:376-390`).
- **Added during the pass**: the refusal marker also gates `lender_consent:new_debt` (`finance.ts:389-402`) and `new_debt_without_consent` is never cleared either (NEW-01).
- **Could not re-verify**: no fixed-seed dispatcher run, no `bun test`, no provider, no lat CLI. Runtime **not re-probed**; the committed specs were not re-executed.
- **Queries used**: grep `COVENANT_COLLATERAL_SALE_MARKER|collateral_sold_without_consent|withCovenantMarker`; grep `lienSaleGuard|checkLenderCovenants|covenantRemedy`; grep `new_debt_without_consent|COVENANT_NEW_DEBT_MARKER|lender_consent:new_debt`; grep `fishLienSaleGuard|isCollateralPledged|pledgedSaleAllowed`; read `lat.md/finance.md#Lender covenants and collateral`.
- **Evidence classes**: every enhancement claim above is source-verified (file:line cited); no new committed-artifact or runtime-probed claims were added.
