# Stage 7 - Realized buyer

**Question:** does the grain go to the top-ranked buyer and the cash match the quoted net revenue?

**Answer:** in the `sell_spot` haul path the top-ranked buyer is the one booked and delivered to. The cash does **not** match the quoted net revenue.

## What works (source-verified)

- `sell_spot` ranks, then sets `deliveryDest = ranked[0]?.buyerId`, books that destination and activates the haul (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:311-368`). Haul completion stamps `buyerId: effectData.dest` on the received lot (`src/farmbench/engine/crop-haul.ts:673`).
- `get_elevator_matrix` shows the chosen offer's realized price and a ticket preview (`src/farmbench/tools/registry/logistics.ts:865-922`), so the agent can compare before acting.
- Settlement uses the lot's buyer id as the destination when no explicit dest is passed (`logistics.ts:1545-1552`).

## What is broken or missing for an agent

### N33-01 - Quoted net revenue is not the settlement amount

`ElevatorBuyerOffer.netRevenueCents` is `gross at the full market price + basis + premium − catalog-midpoint drying − transport − queue idle` (`src/farmbench/engine/elevator.ts:644-692`). Settlement instead:

- prices the **grade** (including bin mixing and inspection) through `settledLotPriceCents` (`logistics.ts:1738-1791`), capped by the lot's booked value (`src/farmbench/engine/market-sale-paths.ts:674-709`);
- applies a reputation **price** multiplier and then a second **terms** multiplier (`market-sale-paths.ts:614-628`; `logistics.ts:1808-1811`);
- charges 8 c/bu/point drying, hardcoded, rather than the catalog midpoint (`logistics.ts:1655` vs `:474-478`);
- applies moisture shrink (`:1661-1678`), cracked and inspection dockage (`:1812-1816`, `:1871`), malting and certification stages (`:1821-1870`);
- cannot charge the queue idle cost (the deferred gate refuses first, `:1618-1632`).

The offer also excludes the moisture discount it displays (`elevator.ts:546-550`), and the matrix ticket feeds that discount into the ticket as a grade discount (`logistics.ts:882-890`).

**Why it matters:** an agent that picks the top-ranked offer by `netRevenueCents` is optimizing a number that is not what it will be paid; the ranking can even prefer a buyer whose quoted premium disappears at settlement because a fresh ranking no longer includes it (`logistics.ts:1567-1580`).

**Fix:** make the ranking and the settlement share the same pricing pipeline (grade, shrink, inspection, dockage, reputation once), or publish the ranked figure explicitly as a pre-grade estimate and return the realized figure alongside it.

## Evidence

- Source symbols: `rankHaulDestinations`, `elevatorBuyerAlternatives`, `settledLotPriceCents`, `destinationRealizedPriceCents`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:311-324`) -> booking (`:361`) -> haul completion (`crop-haul.ts:673`) -> `settle_elevator` (`logistics.ts:1567-1811`).
- No dispatcher probe was run.
