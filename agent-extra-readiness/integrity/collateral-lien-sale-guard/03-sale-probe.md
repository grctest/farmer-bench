# Stage 3 — Sale probe

## Question

After pledging an asset with no release, does every market sell tool refuse to settle it?

## Intended contract (docs)

`lat.md/marketing-channels.md#Ecosystem markets:31-35` and `lat.md/events-markets#Markets and prices:7-11` describe the sale paths; `lat.md/finance.md#Lender covenants and collateral:25-29` states the guard governs pledged assets. The code comment at `src/farmbench/engine/lender.ts:480-482` explicitly scopes the guard to "grain/equipment/livestock sell tools".

## What works

- `sell_spot` blocked a pledged lot (`lotId: L-001`) with `ok: false`, `code: SALE_REQUIRES_LIEN_RELEASE`, `reason: 'lender is co-payee on pledged proceeds'`.
- `sell_spot` also blocked a crop-name pledge (`collateralId: 'corn'` → `sell_spot {crop:'corn'}`) with `SALE_REQUIRES_LIEN_RELEASE`.
- `sell_product` blocked a pledged livestock product (`collateralId:'eggs'` → `sell_product {product:'eggs'}`) with `SALE_REQUIRES_LIEN_RELEASE`.
- `sell_direct` blocked a pledged crop (`collateralId:'corn'` → `sell_direct {crop:'corn', channel:'csa'}`) with `SALE_REQUIRES_LIEN_RELEASE`; the guard runs before channel validation, so the rejection is unambiguous.
- Control: after `release_lien(L-001)`, the same `sell_spot` call no longer returns a lien code — it returns `INVALID_SALE` (diesel is not a crop). The release genuinely clears the guard.

## What is broken or missing for an AI agent

- **A pledged machine was sold anyway.** After `pledge_collateral({collateralId:'utility_tractor_75'})`, `sell_machine({machineId:'utility_tractor_75'})` returned `ok: true`, `code: OK`, `proceedsCents: 316958`, and `machineGone: true`. The handler in `src/farmbench/tools/registry/machinery.ts:441-535` never imports or calls `lienSaleGuard`.
- **`settle_elevator` never checks the lien.** With a pledged lot the call returned `NOT_AT_ELEVATOR` (a storage precondition), never `SALE_REQUIRES_LIEN_RELEASE`; `src/farmbench/tools/registry/logistics.ts:555+` has no guard. A hauled grain lot could therefore be settled out from under the lien.
- **`sell_land` is unguarded.** `src/farmbench/tools/registry/leases.ts:300-394` posts cash and removes the parcel with no lien check, even though owned-land equity is an explicit eligible-collateral category in `eligibleCollateralFromState` (`lender.ts:129-152`).
- Other uncovered sale tools: `sell_forage`, `sell_bulk_lot`, `sell_fish`, `sell_perennial_fruit`, and the machinery auction path. A repository-wide scan found `lienSaleGuard` imported only by `markets.ts`, `market-channels.ts`, and referenced in a comment in `transaction-friction.ts`.

## Fix

1. Add a shared `assertSaleAllowed(state, collateralId)` helper in `src/farmbench/engine/lender.ts` that calls `lienSaleGuard(state.programsState?.applications ?? [], collateralId)` and returns the canonical `SALE_REQUIRES_LIEN_RELEASE` result code.
2. Call it at the top of `sell_machine`, `sell_land`, `settle_elevator`, `sell_forage`, `sell_bulk_lot`, `sell_fish`, `sell_perennial_fruit`, and both machine-auction settlement handlers, using the id the handler already resolves (machineId / parcelId / lotId / product id).
3. Add a regression test that `pledge_collateral` → each sale tool returns `SALE_REQUIRES_LIEN_RELEASE` until `release_lien` is called.

## Evidence citations

`src/farmbench/tools/registry/markets.ts#sell_spot:165-184`, `#sell_product:1106-1116`; `src/farmbench/tools/registry/market-channels.ts#sell_direct:214-230`; `src/farmbench/tools/registry/machinery.ts#sell_machine:441-535`; `src/farmbench/tools/registry/leases.ts#sell_land:300-394`; `src/farmbench/tools/registry/logistics.ts#settle_elevator:555+`; `--seed 1` probe fields `blockedLot`, `blockedCrop`, `sellProduct`, `sellDirect`, `machineSale`, `machineGone`, `elevator`, `afterRelease`.
