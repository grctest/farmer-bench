# Stage 4 — Lien guard

`lienSaleGuard` must gate the actual sales handler, not just produce a notice; this stage traces its definition and every live caller.

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral` names `lienSaleGuard` as the authority that keeps pledged assets from being realised before the lender is paid.

## Source-verified chain

- Definition: `src/farmbench/engine/lender.ts#lienSaleGuard:661-669` composes `isCollateralPledged(applications, id)` (`:493-498`, exact `collateral_pledge:<id>` membership) and `hasLienRelease(applications, id)` (`:633-638`) through `pledgedSaleAllowed(pledged, consent)` (`:679-691`). The latter returns `{allowed:true}` when unpledged or released, otherwise `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason:'lender is co-payee on pledged proceeds'}`.
- Live callers: 14 tool-registry sites plus `engine/market-system.ts:1129` (enumerated in [Stage 3](03-sale-probe.md)). Each is a hard early-return before settlement; none is notice-only.
- The documentation comment at `lender.ts:653-660` now names `pledge_collateral` as the live writer and says "every sale outlet must call this guard", matching the wiring. The contradictory `memo_only` descriptor is in `engine/transaction-friction.ts#LIEN_LOCK_MODE/describeLienLock:362-390`, which has no live caller and is not on the enforcement path — see F2.

## Verdict

**Functional.** The guard is a real gate with broad live coverage. Residual risk is descriptive staleness (F2) and missing agent visibility (F1), not a bypass.
