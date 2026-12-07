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
