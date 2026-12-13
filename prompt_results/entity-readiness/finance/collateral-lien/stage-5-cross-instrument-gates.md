# Stage 5 - Cross-instrument gates

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

This stage is the entity itself: the gate on every asset sale.

## Lien gate

- One shared decision (`lender.ts#lienSaleDecision`) feeds `lienSaleGuard`,
  `lienSaleStatusForLot` and `fishLienSaleGuard`.
- `SALE_REQUIRES_LIEN_RELEASE` is returned by 16+ guarded sites across engine and registry
  (enumerated in stage 3).
- Unpledged lots are never blocked; released liens are never blocked; a pledged lot is
  blocked until `lien_release:<id>` exists, and the enabling tool moves from
  `pay_off_lien` to `release_lien` once the payoff marker exists.
- `LIEN_LOCK_MODE` is `memo_only` in `transaction-friction.ts`: the memo governs
  default-settlement liens that have no pledge writer, while explicitly pledged collateral is
  still refused at the tool layer.

## Covenant gates

`checkLenderCovenants` (day 306) evaluates working capital, debt-to-NAV, current ratio,
capex, new debt, insurance and collateral-sale-without-consent. Thresholds are the published
500,000c / 0.6 / 1.2 / 200,000c. The insurance covenant reads `cropPolicyActiveFor`, which
excludes cancelled, lapsed and settled policies.

## Insurance-maintained requirement

Applies to crop-insured assets and to sales where a policy is the covenant evidence; the
collateral/lien readout exposes policy state through `insuranceMaintained` and the lender
package `insurance_proof` document.

## Bypasses found

The following consuming outlets do not consult the guard before removing inventory or
settling a sale:
- `deliver_to_coop` (community.ts ~726), a grain sale;
- `trade_with_neighbour` (community.ts ~1096), a product sale;
- `settle_negotiated_sale` (advanced-systems.ts ~732);
- `donate` (community.ts ~1470), inventory consumed;
- crop-share lease settlement (lease-engine.ts ~1333), an engine Night sale.

A pledged lot can therefore be realized through these paths with no release, defeating the
lender's co-payee protection. Ranked LIEN-05 (High).

## Inconsistent covenant marker

Six guarded outlets write `collateral_sold_without_consent` when they *block* a sale
(markets, markets-specialty, machinery, structures, leases, logistics); the other guarded
outlets do not. The marker is permanent and feeds `no_collateral_sale_without_consent`, so a
blocked attempt can breach the covenant while an actual unguarded sale leaves no marker
(LIEN-06, Medium).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Shared lien decision | `lender.ts#lienSaleDecision` | source-verified |
| Guard applied at 16+ sites | grep enumeration | source-verified |
| Five consuming outlets bypass | `sellSpotLot` / inventory-decrement call sites | source-verified |
| Covenant marker inconsistent | `withCovenantMarker` call sites | source-verified |

## Verdict

Partially functional: the gate exists and is enforced widely, but it is not a structural property of the sale primitive.
