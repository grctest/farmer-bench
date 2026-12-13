# hill_quarter_160 findings and fixes

All findings **source-verified**; no runtime probe.

## HQ-01 (Medium) - Published auction rent is not the bid gate

- **Where:** `src/farmbench/tools/registry/land-auctions.ts` (`get_land_auctions`/`bid_on_land_auction` reserve branches); `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
- **Why:** The rent lot publishes 28,000¢/ac, but the C-class engine reserve is `340,000 × 0.032 × 0.82 × cycle ≈ 8,922` at cycle 1 (range 5,353-12,491 across 0.6-1.4). The two numbers differ 3.1× at cycle 1.
- **Fix:** Publish the authoritative reserve with each lot and mark the catalog rent advisory when the engine reserve gates.
- **Positive regression:** the displayed rent equals the minimum accepted bid.
- **Negative regression:** a no-purchase-price parcel still gates on catalog rent.

## HQ-02 (Low) - C-class weakness is spread across several reads

- **Where:** `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` / `#SOIL_CLASS_YIELD_MULT`, `#soilClassYieldTableProvenance` (external review pending); `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`; `src/farmbench/engine/lease-engine.ts#LEASE_AUCTION_PRICING.soilRentMultiplier`.
- **Why:** An agent sees a lower yield multiplier, lower rent multiplier, NAV write-down and texture-driven erosion separately; no single explanation ties them to "C ground".
- **Fix:** Add a status note summarizing the class's yield/rent/NAV treatment (as done for flood risk), not a new mechanic.
- **Positive regression:** field status names the C-class effects.
- **Negative regression:** other classes are unchanged.

## HQ-03 (Low) - Documented dead helpers have advisory callers

- **Where:** `src/farmbench/tools/registry/leases.ts` ~1861, ~2103, ~2117; `src/farmbench/tools/registry/observability.ts` ~622-630.
- **Fix:** Update docs to "advisory quote".

## HQ-04 (Low) - Private constants cited as public

- **Where:** `src/farmbench/engine/lease-engine.ts` (`SOIL_RENT_MULTIPLIER` etc. are private aliases; `LEASE_AUCTION_PRICING` is public).
- **Fix:** Cite the public table or export the aliases.
