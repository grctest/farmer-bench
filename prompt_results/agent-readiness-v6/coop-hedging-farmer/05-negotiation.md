# 21.5 Negotiation and sale — seeded reservation, bands, accepted-lot consumption
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Step | Tool/engine | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Open | `open_negotiation` advanced-systems.ts:326 | `createNegotiationSession:280` (negotiation.ts) stores seeded reservation `seededReservationPriceCents:181` (:305) from runSeed+sessionId+profile+relationship | source-verified | ✓ hidden seeded |
| Offer | `make_negotiation_offer` :469 | `submitNegotiationOffer:366`: non-integer/non-positive → INVALID (:370-376); non-open → REFUSED; expired → EXPIRED (:380-385); round>maxRounds → refused (:386-392); accept iff offer crosses reservation by direction (:421-433); counter via `counterQuoteForRound:256` | source-verified | ✓ bounded rounds/expiry, caller price cannot replace reservation |
| Status | `get_negotiation_status` :161 | session read | source-verified | ✓ |
| Settle | `settle_negotiated_sale` :557 | accepted+agreed price required (:584-592); already-settled guard (:593-599); price band `negotiatedSalePriceWithinBand:116` vs engine mark (:624-635); buyer standing block (:637-649); consumes via `sellSpotLot:650` at agreed price, caller priceCents → `ignoredPriceCents` (:687); records buyer reputation `recordBuyerSale:662` | source-verified | ✓ price; **quantity ✗ F21-02** |
| Expiry sweep | Night | expired negotiation ids in `advanceFinancialLifecycles` (financial-lifecycle.ts:71) | source-verified | ✓ |

F21-02 (historical F21-03): quantity resolution at advanced-systems.ts:605-608 — `acceptedOffer.quantity>0 ? it : numberArg(input,'quantity', lot.quantity)`. Offers persist quantity only if farmer supplied it (`farmerOffer` spread negotiation.ts:415); counterparty offers carry none. So a session accepted without quantity settles caller-chosen (or whole-lot) quantity at the agreed price. Lot identity likewise caller-overridable (:600 lotId arg before session.subjectId). **Verdict: Partial (Low).**
