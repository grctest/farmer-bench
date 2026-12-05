# 2. Destination ranking — Partially functional

Seed/ruleset/horizon: not re-probed / single / 365d. Source-verified.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| get_elevator_matrix `*` (lotId or cropId+bushels) | logistics:797 | rankHaulDestinations:440 filters catalog channels by crop + premiumChannelEligible + remainingReceivingBu≥qty (:478-486); terms engineBuyerTermsOverrides+deriveBuyerTerms (:460-464), caller overrides param exists but tool passes none; elevatorBuyerAlternatives (elevator.ts:617) ranks net = price+premium+basis−drying−discount−freight(loads×PROVISIONAL_FREIGHT_CENTS_PER_KM:532) with queue from booked+competitor occupancy (:519-526) | read-only | competitorQueueBuForDay state | scheduled bookings | destinations[] netRevenue, premium/basis per bu (:905-923) | none | tools/registry/logistics.ts#rankHaulDestinations:440; engine/elevator.ts#elevatorBuyerAlternatives:617 #destinationRealizedPriceCents:1307 | source-verified | partial |

No public rank_haul_destinations tool invented — helper internal, tool is get_elevator_matrix (V30-02 fixed). Caller basis/premium not settlement truth: settle path ignores caller price/basis/premium (logistics:1541-1549, echoed ignored).

Edges: (1) no lot.unit check — quantityBu=lot.quantity (:819) treats kg/root lot as bu in ranking. (2) Empty ranked (qty>every receiving cap, or no eligible channel/no market price rankHaul returns []:459) still builds ticket at raw quote with dest=null, settlementCents>0 (destinationRealizedPriceCents empty→premium/basis 0, elevator.ts:1320-1336) — preview looks settleable when nothing can receive it. Finding V30-03 (Medium). Moisture: lot moisture used, caller moisturePct ignored+echoed (:880-883) — correct.
