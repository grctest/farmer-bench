# 02 — Covenants and collateral

**Gate fires: YES. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/finance.md#Lender covenants and collateral`: borrowing base, pledged collateral, lien release, covenant breach remedies.

## Observed implementation

- `src/farmbench/engine/lender.ts:66-77` — `LENDER_COVENANTS` is a closed 7-item set: min working capital, max debt-to-NAV, min current ratio, capex cap, no new debt, insurance maintained, no collateral sale without consent. Thresholds at `:80-85`; `COVENANT_CHECK_DAY = 306` at `:88`.
- `src/farmbench/engine/lender.ts:795-835` — `checkLenderCovenants` short-circuits before day 306 (`:800`), drops prior-year breach markers (`:808-810`), clears the spread step-up when cured (`:811-821`), otherwise posts a waiver request with fee (`:823-835`). Comment at `:790-794` confirms an unfiled package cannot skip the check.
- `src/farmbench/engine/lender.ts:401-419` — `covenantRemedy(breachCount)` returns `waiverFeeCents = WAIVER_REQUEST_FEE_CENTS * count`, `rateStepUpPts`, `cureByDay = 306`.
- `src/farmbench/engine/lender.ts:199-211` — `borrowingBaseCents(eligibleReceivables, inventory, haircut)` with `haircut ∈ [0,1)` validation; `:501` `recordCollateralPledge`.
- `src/farmbench/engine/lender.ts:661-669` — `lienSaleGuard(applications, collateralId)` delegates to `pledgedSaleAllowed(isCollateralPledged, hasLienRelease)`, returning `SALE_REQUIRES_LIEN_RELEASE`. Comment at `:654-660` designates `pledge_collateral` in the finance-credit registry as the live writer and asks every sale outlet to call the guard.
- `src/farmbench/engine/lender.ts:108` — `lenderReviewWindowOpen` present. Tool surface: `tools/registry/finance-credit.ts:663,1173` (`pledge_collateral`), `:753,755,836,885` (`release_lien`).

## Assessment

Covenants are checked deterministically at day 306 with a waiver/cure path; pledged assets cannot be sold without a recorded lien release. All cited symbols are in their cited files. No finding specific to this stage.
