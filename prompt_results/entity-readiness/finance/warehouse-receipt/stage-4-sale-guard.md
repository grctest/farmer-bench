# Stage 4 - Sale guard

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## The guard

`lienSaleGuard(applications, id)` -> `lienSaleDecision` -> `pledgedSaleAllowed(pledged,
released)`. A pledged, unreleased id returns
`{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason:'lender is co-payee on pledged
proceeds'}` with `enablingTool: 'release_lien'` when a payoff exists, else `'pay_off_lien'`.
A forged `released` argument is impossible: the guard takes only applications and the id and
reads the markers itself. `lienSaleStatusForLot` exposes the same decision.

## Outlet coverage

Guarded (grep): `sell_spot`, `settle_elevator`, `sell_direct` (product and settlement lots),
`settle_specialty_contract`, `sell_forage`, `sell_product` (honey), `place_limit_order`
fill, forward delivery, machinery/equipment auctions and sales, structures, leases,
diversification, manure, perennial blocks, fish sales.

Unguarded consumers of the same stored-grain inventory:
- `deliver_to_coop` (`registry/community.ts` ~726) - a bushel grain sale;
- `trade_with_neighbour` (`registry/community.ts` ~1096);
- `settle_negotiated_sale` (`registry/advanced-systems.ts` ~732);
- `donate` (`registry/community.ts` ~1470);
- crop-share lease settlement (`engine/lease-engine.ts` ~1333).

A pledged stored-grain lot can therefore be sold through those paths with no release. This
is WR-06 (High) in `findings-and-fixes.md`; the storage precondition is WR-05. Also
`sell_product` for honey checks the product key, not the lot id (WR-07).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Guard decision is state-only | `lender.ts#lienSaleDecision` | source-verified |
| Many outlets guarded | grep enumeration | source-verified |
| Five consumers unguarded | `sellSpotLot` / inventory callers | source-verified |
| Product-key guard can miss a lot pledge | `registry/markets.ts` ~992 | source-verified |

## Verdict

Partially functional: the guard is hard where it is called, but it is not a property of the sale primitive.
