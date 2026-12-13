# Stage 4 - Spatial and setback interaction

Question: do input purchases and terms read the supplier standing (rather than a caller label), and does the interaction use the neighbour's `distance_km`, `bearing`, `sensitive_crop` or `water_body` flags where the documented seam requires them?

## Verdict

Fully functional. Input purchases read only persisted supplier standing, never a caller label. The input supplier is a market counterparty with no parcel or neighbour record, so the neighbour geometry seam does not apply; where a purchase does touch spatial state (manure, spray, water), it is the separate domain tool that consumes geometry, not the supplier purchase.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Purchase price from persisted standing | `input-market.ts:686-689` (`getInputSupplierReputationScore` -> `reputationServiceFeeMultiplier`) | source-verified | Pass |
| Quote from persisted standing | `market-input-quote.ts:76-81` | source-verified | Pass |
| No caller price/standing accepted | `order_input` reads no price or standing argument; closed schema rejects extras; `ignoredArgs` echoes caller stock | source-verified | Pass |
| Supplier has distance/bearing/sensitive flags | Supplier policies in `products/manifest.json` have none; they are not neighbours | source-verified | Not applicable |
| Neighbour geometry seam still real for neighbours | `community.ts#driftComplaintRisk` (789), `#nearestSensitiveNeighbour` (945) | source-verified | Pass (different entity) |
| Spatial gates on purchased inputs | e.g. `manure.ts` setback/winter checks, `application-constraints.ts#checkApplicationLabel`, water-rights gates - applied by their own tools | source-verified | Pass |

## Trace

The supplier interaction is deliberately non-spatial: a supplier policy row carries categories, delivery mode, pricing mode, bulk tiers, strike exposure and price-shock flags, but no location. The purchase path prices only from `getInputSupplierReputationScore(state, supplier.id)`; it does not read `distance_km`, `bearing`, `sensitive_crop` or `water_body`, and the agent cannot inject them to change the quote. When the purchased input is later applied, spatial constraints are enforced by the applying tool (spray label buffers, manure setbacks, irrigation feasibility) against persisted field truth, which is the documented separation.

## Findings

None at this stage.
