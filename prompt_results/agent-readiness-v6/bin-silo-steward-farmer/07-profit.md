# Stage 7 — Profit

Tools: `sell_spot` (markets-tool-sell-spot.ts:123), `schedule_delivery` (logistics.ts:1260) → `haul_load` (:937) → `settle_elevator` (:1368), `sell_direct` (market-channels.ts:403).

| Element | Evidence (source-verified) |
|---|---|
| Sale gates (all outlets) | Shared lot gates: cropQualityRefusal / saleRefusalFor (market-sale-paths.ts, lat crop-operations.md:55), storage pest buyer gate, mycotoxin sample grade via effectiveGradeForLot, bushelOnlyLotBlock for non-bu at elevator (marketing-channels.md:127). Caller price keys rejected/ignored: settle_elevator ignores priceCentsPerBu/basis/premium echoed ignoredArgs (lat tool-catalog.md:39); sellSpotLot overrides caller price >2× engine quote (lat crops.md:135) |
| Elevator path | scheduleHaulBooking advisory only; live = schedule_delivery same-day booking required for haul_load (bu only), settle_elevator builds ticket via buildSettlementTicket with moisture disposition, drying-fee credit for on-farm drying (provenance carried on receipt lot L-<order>-ELEV, lat crop-operations.md:33), grade/mycotoxin/inspection dockage, queue/freight. Replay key elevatorSettlementTicketId persisted once (marketing-channels.md:67) |
| Direct/spot | settledLotPriceCents (market-sale-paths.ts:396) + GRADE_DISCOUNTS; inventory removed, cash posted once |
| Storage costs in | Prep 2500 once/year, bait 4000 (storage pest), aeration fan per call, isolation  (co-storage move), Night shrink quantity/value loss, heating loss |
| NAV | scoreFarmRun (scoring.ts:1033) cash+inventory at book value; assertStateInvariants (invariants.ts:118) + assertBinEntryState (:205) next tick |
| Repeated cycles | Prep→store→aerate→sell repeatable in source (prep once/year constraint is the friction); no source-verified double-post: shrink single writer per class, elevator ticket once-key |
| Counterfactual | Storage vs immediate sale profitability: **not executed** (no probes/scripts). README committed-artifact seeds 1–3 unprofitable overall |
| file:symbol | markets.ts#sellSpotLot; logistics.ts entries; elevator.ts#buildSettlementTicket/#elevatorMoistureDisposition; market-sale-paths.ts#settledLotPriceCents |
| Evidence | mechanism source-verified; profitability not established |
| **Gate verdict** | Settled/durable Pass (source); Repeatable/economical **Not established** |
