# Stage 2 — Destination ranking

**Verdict: Partially functional.** `rankHaulDestinations` is a live engine-authoritative helper with a real caller (`getElevatorMatrix`, `haul_load`, `sell_spot`), and `destinations[]` is now exposed (V30-02). However the capacity used to filter/rank buyers excludes NPC bookings that the booking gate includes, the basis/premium standing seam differs from settlement's standing authority, and the provider schema cannot express the crop/quantity or destination arguments needed to drive the ranker.

## Evidence context

seed `1` (not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Gate matrix

| Gate | Result | Evidence / symbol |
|---|---|---|
| Exposed (one registry entry, schema admits args) | **Fail** for crop/quantity/`dest` mode; lot-form OK | `logistics.ts#getElevatorMatrix`; `registry.ts#readToolArgKeys`; dated `docs/reference/tools/logistics.json` |
| Reachable | Yes at handler level; no state precondition | `rankHaulDestinations(state, context, crop, quantityBu, moisturePct, overrides)` |
| Executed | Yes — called at `logistics.ts:833` (matrix), `1035` (haul), `1573` (settle), `markets-tool-sell-spot.ts:310` (spot) | source-verified |
| Effective | Partial — net revenue is `gross + basis + premium − drying − freight − queueIdle`, with moisture discount *reported but not deducted*; no shrink, grade, handling or reputation at this stage | `elevator.ts#elevatorBuyerAlternatives` (612-693) |
| Observable | Yes — `destinations[]` includes per-buyer disposition, net, premium, basis, discount, drying, freight, queue, accepted/deferred bu, remaining capacity | `logistics.ts:914-932` |
| Settled/durable | N/A (advisory); but its `settlementCents` preview is not the cash settlement | `logistics.ts:873-881, 913` |

## Complete trace

1. **Catalog buyer eligibility** — `rankHaulDestinations` filters `context.catalog.markets.channels` by crop id (`channel.crop_ids` includes crop/`*`/`marketCrop(crop)`), `premiumChannelEligible` (certification + daily capacity, `logistics.ts:386-425`), and `remainingReceivingBu(state, channel.id, catalog) >= quantityBu` (476). **The last predicate is farm-only capacity** (`remainingReceivingBu` at 151-166 calls `bookedDeliveryBu` and never `competitorQueueBuForDay`), so a buyer whose day is already full of NPC bookings is still ranked.
2. **Basis / premium** — `deriveBuyerTerms` (355-384) reads `state.extendedSystems.marketSalePaths.counterpartyStanding[channel.id]` raw and applies `BUYER_BASIS_CENTS_PER_STANDING_POINT = 2` above a neutral 70; catalog `price_premium_pct` supplies premium. `rankHaulDestinations` merges `engineBuyerTermsOverrides(state)` (dead — no writer, single reader at 341) and caller overrides (never supplied by any registered tool).
3. **Moisture disposition / drying / shrink** — `elevatorBuyerAlternatives` uses `elevatorMoistureDisposition` (`accept|dry|reject`), computes a moisture discount for display only (630-632), and `elevatorDryingFeeCents(qty, moisture, gate, dryingFeeCentsPerBuPerPoint)`. In the ranking path the rate is the **catalog midpoint** `(min+max)/2` (`logistics.ts:463-467`). Scale shrink is **not** priced in the ranking offer (comment at 658-660 says the moisture discount is similarly excluded), but `settle_elevator` applies both shrink and the moisture discount indirectly.
4. **Freight** — `PROVISIONAL_FREIGHT_CENTS_PER_KM = 185` × `truckLoadsForBushels(quantityBu)` (`elevator.ts:91-99`); `haulDistanceKm` uses the seeded co-op neighbour distance when present (`logistics.ts:210-225`).
5. **Shared receiving capacity / competitor bookings** — `canonicalDeliveryDest` maps buyer id → receiving key (237-239); `remainingReceivingBu` (151-166) subtracts only farm bookings; `receivingDestinationCapacities` (174-189) repeats that readout. `competitorQueueBuForDay` (283-291) sums `state.competitors.elevatorSlots[].bookedUnits` — **5,000 bu/day** from `competitor-arena.ts#elevatorSlots` (121-124, catalog shares 35+20+55+10 = 120% capped at 5,000). The ranker adds a *fraction* of that NPC backlog to each buyer's `queuedBu` via `occupancyShare` (484-517).
6. **Rank arithmetic** — `elevatorBuyerAlternatives` sorts by `netRevenueCents` desc, then `queueWaitHours` asc, then buyer id (`elevator.ts:687-692`). `destinationRealizedPriceCents` (1270-1300) folds the chosen offer's per-bu premium+basis into the raw market quote; unknown destinations fall back to `offers[0]`.
7. **Caller-price integrity** — basis/premium/discount are engine inputs; `settle_elevator` echoes caller price/basis/premium in `ignoredArgs` (`logistics.ts:2108-2112`). Caller basis/premium cannot become settlement truth at the ranking stage.

## Source-derived defects

- **H5 — capacity truth split.** The ranker's eligibility predicate and the matrix's `remainingCapacityBu`/`receivingDestinations` use `remainingReceivingBu` (farm-only), while `schedule_delivery` (`logistics.ts:1346-1349`) and `scheduleHaulBooking` (676-679) add `competitorQueueBuForDay`. The matrix therefore reports a buyer as rankable/available that the booking gate refuses with `SLOT_FULL`.
- **M4 — two standing authorities.** Ranking reads raw `counterpartyStanding` (neutral 70, no reputation, no regulator compliance); settlement uses `getBuyerStanding` which blends reputation + delivery standing and folds `regulatorComplianceFactor`. The matrix's `netRevenueCents` and `realizedPriceCentsPerBu` therefore do not predict settled cash.
- **L3 — dead override seam.** `engineBuyerTermsOverrides` reads `marketSalePaths.buyerTermsOverrides`, which no module writes (single source reference). Both `selectElevatorBuyer` and `binMixingDockageCents` are exported with no live call site.
- **M2 — drying-rate mismatch.** Ranking uses the catalog midpoint, `settle_elevator` hardcodes `8` (`logistics.ts:1658`), and `sell_spot` uses the catalog midpoint (`markets-tool-sell-spot.ts:548-555`). A wet load's ranked net systematically disagrees with its posted drying charge.
- **H3** — the crop/quantity and `dest` forms are absent from the exported schema (see Stage 1).
- **L7** — `grossRevenueCents = quantityBu × priceCentsPerBu` in `elevatorBuyerAlternatives` is not rounded/safe-integer asserted (`elevator.ts:649-650`), unlike settlement helpers.

## Resolved since prior audit

- The ranked destination matrix (`destinations[]`) is now published (V30-02).
- Caller basis/premium cannot set settlement truth: `settle_elevator` ignores them (`ignoredArgs`) and `destinationRealizedPriceCents` derives price from ranked engine offers.
- `selectElevatorBuyer` is still exported with no caller (previously F15) — not resolved.
