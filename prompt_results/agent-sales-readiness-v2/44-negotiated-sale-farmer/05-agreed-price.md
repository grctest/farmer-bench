# Stage 5 - Agreed price

Question: is `negotiationAgreedPriceCents` the engine-derived price used for payment?

## What works

- **source-verified** `negotiationAgreedPriceCents(session)` returns
  `negotiationAcceptedOffer(session)?.priceCents ?? null` (`engine/negotiation.ts:590-609`), i.e. the
  last **farmer** offer once the session is `accepted`.
- **source-verified** `settle_negotiated_sale` reads it from the persisted session
  (`advanced-systems.ts:661-668`) and passes it as `priceCentsPerUnit` to `sellSpotLot` with
  `priceIsStateDerived = true` (`:780-798`), so for an ordinary lot the agreed price is the price
  paid. The same helper is used by the lease settlement (`leases.ts:572-601`) and the public
  session readout (`advanced-systems-negotiation.ts:53`).
- **source-verified** The caller `priceCents` on settlement is never used as the sale price: it is
  read only to echo (`advanced-systems.ts:766, 824-826`). **probe**: passing `priceCents: 1` to a
  settlement that paid 12 cents returned `ignoredPriceCents: 1` and `ignoredArgs: ["priceCents"]`.
- **source-verified** Settlement is refused when there is no accepted offer
  (`PRECONDITION_FAILED`, `:661-668`), when the session was already settled (`ALREADY_SETTLED`,
  `:670-676`), and when the subject is not an output (`:651-660`).
- **probe** The settlement returned `priceCents: 12` and `revenueCents: 12,000` for 1,000 kg of the
  L-003 lot.

## What is broken or missing for an agent

- **source-verified** The agreed price is **not engine-derived**: it is the agent's own last
  offer, accepted by the seeded threshold. The engine contributes the acceptance threshold and the
  later settlement band, not the price. Calling it "engine-derived" overstates it; a rational agent
  can set it anywhere between the band floor and the acceptance threshold.
- **source-verified** The agreed price can be the farmer's lowball (probe: 1 cent accepted). It is
  then blocked only at settlement, which resets the session to `refused` (stage 6).
- **source-verified** When the lot grades `sample`, `sellSpotLot` ignores the agreed price and
  settles at the supplied authoritative mark (`engine/markets.ts:1036-1039`), yet the handler's
  response still reports `priceCents: agreedPriceCents` (`advanced-systems.ts:817-830`). The
  reported price and the settled price can disagree.
- **source-verified** If the accepted offer carried no quantity, the caller chooses quantity at
  settlement (`advanced-systems.ts:721-724`), so the settled quantity need not match the deal.
- **source-verified** The negotiation can be opened on a crop id rather than a lot id; in that case
  `subjectLotId` is undefined and any inventory lot may be settled (`advanced-systems.ts:683-705`).
  Only the unit (if the offer named one) and the settlement band constrain the product.

## Fixes

1. Either derive the agreed price from the engine (e.g. the round's counterquote or a published
   split of the opening/reservation gap) or document it as "accepted farmer offer".
2. Reject an accepted session whose agreed price is outside the settlement band at offer time
   (stage 4 fix 3), so a lowball cannot be accepted.
3. Report the actual settlement price from `sellSpotLot` (or reject a sample-grade lot) instead of
   echoing the agreed price.
4. Require the settled lot's product to match the session subject/crop even when the subject is not
   an inventory lot.
