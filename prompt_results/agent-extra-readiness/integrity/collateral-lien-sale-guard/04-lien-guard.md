# 04 — Lien guard

## What the docs promise

`lat.md/finance.md#Lender covenants and collateral` names `lienSaleStatusForLot` as "the one lien-aware sale gate for a consumed lot" and `lienSaleGuard` as sharing the same decision. `fishLienSaleGuard` is listed as the live fish guard.

## Live implementation

`src/farmbench/engine/lender.ts`:

- `lienSaleGuard(applications, collateralId)` (`:912`) delegates to the private `lienSaleDecision`.
- `lienSaleDecision` calls `pledgedSaleAllowed(pledged, released)` and sets `enablingTool` to `release_lien` when a payoff exists, otherwise `pay_off_lien`.
- `pledgedSaleAllowed` (`:1029`) allows when `!pledged || lenderConsent`, otherwise returns `SALE_REQUIRES_LIEN_RELEASE` with reason `lender is co-payee on pledged proceeds`.
- `lienSaleStatusForLot(state, lotId)` (`:961`) returns `{lotId, pledged, payoffReady, releaseRequired, saleBlocked, code, enablingTool}` for readouts.
- `fishLienSaleGuard(applications, lots)` (`:992`) checks **every** fish lot in the supplied list, ignoring a caller lot id.

## Caller verification

- `lienSaleGuard` has 15+ live tool call sites (listed in [03-sale-probe.md](03-sale-probe.md)); it is not an advisory helper.
- `lienSaleStatusForLot` has call sites in every consumed-lot outlet plus the readout helper `pledgedLotRefusal` (`market-channels.ts:118`).
- `fishLienSaleGuard` is called by the fish sale tool and the animal-enterprise settlement path.

## What the probe observed

- Blocked with `SALE_REQUIRES_LIEN_RELEASE` while pledged; allowed after `pay_off_lien` + `release_lien`.
- `get_lender_status` reported `lienPayoff: false → true`, then `lienRelease: true`.

## Gaps recorded

- No read-only inventory tool exposes the lot-level lien status, so the "lot badge" in the docs is only available via `get_lender_status` (`get_inventory` returns raw lots). See F4.
- `recordLienRelease` clears every year's `COVENANT_COLLATERAL_SALE_MARKER`, not only the released collateral's year/record. See F5.
