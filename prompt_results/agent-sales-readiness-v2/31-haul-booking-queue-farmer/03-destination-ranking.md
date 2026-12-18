# Stage 3 — Destination ranking

**Question:** does `rankHaulDestinations` have a live caller and actually change the chosen buyer?

**Docs:** `lat.md/marketing-channels.md#Elevator and freight`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Markets and logistics`.

## What works

- **source-verified** `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` is a pure, deterministic pipeline: engine buyer-term overrides (`engineBuyerTermsOverrides`) + catalog/standing terms (`deriveBuyerTerms`) → per-channel `ElevatorBuyerTerms` (price, drying gate, moisture discount, drying fee, premium, basis, distance, unloading rate, queue) → `elevatorBuyerAlternatives`, which sorts by net revenue, then queue wait, then buyer id.
- **source-verified** Live callers exist: `getElevatorMatrix` (readout), `haulLoad` (reporting/fallback), `settle_elevator` (pricing), `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (delivery destination and the `scheduleHaul` booking), and `src/farmbench/tools/registry/storage.ts` (overflow haul suggestion).
- **source-verified** On the `sell_spot scheduleHaul` path the ranking really selects the buyer: `deliveryDest = rankedDestinations[0]?.buyerId || ...`, and `scheduleHaulBooking` books to it.
- **probe-verified (P4)** On seed 1, `sell_spot {quantity: 800, scheduleHaul: true, enforceDelivery: true}` chose `coop_contract` (ranked #1) and created the delivery booking and active haul order for it.

## What is broken or missing

- **probe-verified (P2) / source-verified** `rankHaulDestinations` does **not** change the buyer on the main elevator booking path. `schedule_delivery` never calls it; `haul_load` calls it but then sets `dest = bookedBuyerId ?? ranked[0]?.buyerId ?? 'elevator'` and a covering booking is mandatory, so the booking's buyer always wins. In probe P2 the booking was `processor`, the haul went to `processor`, and the result still reported `rankedBuyerId: coop_contract`. The ranking is metadata, not a decision.
- **probe-verified (P1) / source-verified** The ranking filters on `remainingReceivingBu >= quantity`, which ignores NPC occupancy, so it can rank a buyer the booking gate will refuse (`spot_elevator` at 5,000 NPC). It is also blind to `processor`/`feed_mill`/`elevator` because they are not catalog channels, even though they hold the only real headroom.
- **source-verified** `elevatorBuyerAlternatives#elevatorBuyerAlternatives` reports `discountCents` but explicitly does not deduct it, and the ranking omits the 3c/bu handling fee and scale shrink that settlement actually bears. Ranked net is therefore optimistic versus the ticket.
- **source-verified** `deriveBuyerTerms` reads `counterpartyStanding[channel.id]` directly, bypassing `getBuyerStanding`'s aliases and regulator-compliance blend. A miss recorded under `elevator` is invisible to the `spot_elevator` channel's basis, while settlement still sees it through the alias.
- **source-verified** The NPC "occupancy share" added to each buyer's queue only affects the ranking when queue > unloading capacity; with a 5,000 NPC total and a 5,000-bu/day unloading rate it is normally a cosmetic `queueWaitHours`.

## Fix

1. Make booking rank-aware: `schedule_delivery` should accept a lot or a ranked offer, or `haul_load` should refuse a booking whose buyer is not the ranked choice (with an explicit `rankingBypassed` acknowledgement).
2. Persist `rankedBuyerId` on every `schedule_delivery` booking so the audit trail says which buyer the ranker wanted.
3. Rank against effective capacity (`band − NPC`) and include every receiving key, marking non-channel keys as bookable-but-unranked if they cannot be priced.
4. Fold handling, shrink and the moisture discount into `netRevenueCents` (or label them as excluded) so the ranked net reconciles to the ticket.
5. Route `deriveBuyerTerms` through `getBuyerStanding` so ranking and settlement share one standing.
