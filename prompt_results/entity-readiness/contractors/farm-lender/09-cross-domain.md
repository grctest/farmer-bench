# 09 — Interaction with fields, herds, machines and staff

Verdict: **Partially functional**. Credit touches the ledger, collateral, liens and sale eligibility, not field or herd biology; pledging does not mutate crop inventory and there is no hidden machine/labour capacity dependency. However, the lien gate is **not** enforced at every sale outlet, and machine collateral can theoretically be double-pledged under two id spellings.

## Evidence matrix

| Check | Symbol / source | Result | Evidence |
|---|---|---|---|
| Pledge does not mutate crop inventory | `pledge_collateral` → only `programsState.applications`/`funds` + notice | yes | source-verified |
| Pledge does not depend on machine/labour capacity | same | no capacity read; only `resolveCollateralValueCents` asset lookup | source-verified |
| Sale outlets applying lien gate | `sell_spot`, `sell_direct`, `sell_product`, `settle_elevator`, `sell_machine`, `sell_structure`, `sell_land`, `sell_forage`, `sell_fish`, `sell_bulk_lot`, `sell_perennial_fruit`, `sell_specialty_contract`, machinery auctions, energy export, donation, co-op delivery, `dispose_residue_failed_lot` | guarded via `lienSaleGuard` / `lienSaleStatusForLot` / `lotSettlementGuard` | source-verified |
| **Outlet bypass 1 — negotiated sale** | `src/farmbench/tools/registry/advanced-systems.ts` `settle_negotiated_sale` (calls `sellSpotLot` at ~line 813, no `lienSaleGuard`) | sells a pledged lot without release | source-verified |
| **Outlet bypass 2 — neighbour sale** | `src/farmbench/tools/registry/community.ts` `trade_with_neighbour` action `sell` (calls `sellSpotLot` at ~line 1131; `neighbourSaleBlock` has no lien) | sells a pledged lot without release | source-verified |
| Engine sale helper has no lien check | `src/farmbench/engine/markets.ts#sellSpotLot` | no lien read; relies on caller | source-verified |
| Machine double-id collateral | `resolveCollateralValueCents` matches `machineId` OR `equipmentId`; no aggregate exclusion | standard opening machines use the same value for both; not exploitable today, a latent risk if ids diverge | source-verified |
| Machine sale checks both ids | `src/farmbench/tools/registry/machinery.ts` around `sell_machine` | checks both `machineId` and `equipmentId` | source-verified |
| Field/herd biology independence | `lender.ts` imports `fuel-pricing`, `food-safety`, `insurance-engine`, `ledger`, `credit` | no field/animal state mutation | source-verified |
| Collateral outlet gate | `collateralOutletLotDecision` (refused/contaminated lots pledge 0; diesel via fuel gate) | shared refusal, no premium exit | source-verified |

## Trace

- **Sale gate.** `lienSaleGuard(applications, id)` → `pledgedSaleAllowed(pledged, lenderConsent)` → `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason, enablingTool}`. `lienSaleStatusForLot` builds the same decision with `payoffReady`, `releaseRequired`, `saleBlocked`, `code`, `enablingTool` and is used by the lot-badge/settlement paths so the badge and refusal agree.
- **`settle_negotiated_sale`**: resolves an accepted output negotiation session, validates the lot matches the session subject, checks standing and price band, then calls `sellSpotLot`. No lien check interposes. A pledged lot can therefore settle via a negotiated contract without `pay_off_lien`/`release_lien`.
- **`trade_with_neighbour` 'sell'**: resolves a lot by product, calls `neighbourSaleBlock` (traceability/food safety/graded hold) and then `sellSpotLot`. No lien check.
- **Collateral value of lot**: `resolveCollateralValueCents` requires a warehouse receipt for lots and runs `collateralOutletLotDecision`; refused/contaminated lots return null/0 and cannot be pledged.

## Notes

- The design contract in `lat.md/finance.md` says "Spot, elevator, direct, livestock-product, donation and forced-sale disposal paths ask the query instead of re-deriving pledge state, so the lot badge and the refusal cannot disagree." That list omits `settle_negotiated_sale` and `trade_with_neighbour`; both are provider-visible sale paths.
- Fix direction: guard both in the tool handler (or inside `sellSpotLot` as a fail-closed backstop keyed on the lot id), returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` from `lienSaleStatusForLot`.
- Pledging a machine does not distract from its use in work orders: the pledge is purely a marker; the market sale is the only lien-gated exit. That is acceptable but worth noting (a pledged machine can still be worked).
