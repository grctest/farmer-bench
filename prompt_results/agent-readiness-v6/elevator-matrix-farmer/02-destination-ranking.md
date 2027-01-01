# Stage 2 — Destination ranking

> **Run context:** seed not run; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon 365 days. Evidence class: `source-verified`; no runtime probe.

**Stage verdict: Partially functional.** The ranked matrix is real, state-derived and exported through `get_elevator_matrix`, but the rank arithmetic has three cross-surface inconsistencies (EM-03, EM-04, EM-05) and an incomplete schema surface (EM-08).

## Complete trace

| Link | Symbol / location | What it does |
|---|---|---|
| Public tool | `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix` (name `get_elevator_matrix`, order 54.25, domain `logistics`, phase `*`) | Resolves lot or crop, derives `quantityBu` and `moisturePct`, calls `rankHaulDestinations`, optional `dest` picks a ranked offer or errors with `VALIDATION_ERROR` + `available`; returns ranked `destinations[]`. |
| Catalog buyers | `src/farmbench/catalog/data/markets/markets.json` `channels[]` | `spot_elevator` (elevator, slots morning/afternoon), `coop_contract` (contract, 2% premium, 4,000 capacity), `direct_csa` (direct, 22%), `food_hub` (direct, 8%), `direct_local` (direct), `oil_crush` (direct, 4%), `florist_direct`, `flower_cull`, `cover_mix_service`. |
| Receiving bands | `src/farmbench/catalog/data/grain-handling/receiving.json` → `logistics.ts#BUYER_RECEIVING_CAPACITY_BU`, `receivingCapacityBu`, `canonicalDeliveryDest` | One capacity/queue key per ranked buyer (`elevator` 5000, `spot_elevator` 5000, `coop_contract` 6000, `processor` 8000, `feed_mill` 6000, `food_hub` 4000, `direct_csa` 2000); unknown dest falls back to 5000. |
| Eligibility filter | `logistics.ts#premiumChannelEligible` | Direct channels only: requires an active certification when the channel declares `requires_certification`, and checks `daily_capacity_units` vs `directSales` for the same crop/day. |
| Capacity filter | `logistics.ts#rankHaulDestinations` (`remainingReceivingBu(state, channel.id, catalog) >= quantityBu - 1e-9`) | Drops any channel without enough *remaining capacity* for the whole lot. |
| Engine term derivation | `logistics.ts#deriveBuyerTerms` | Basis = `round((standing[channel.id] - 70) * BUYER_BASIS_CENTS_PER_STANDING_POINT)`; premium = catalog `price_premium_pct` × price. Also merges `engineBuyerTermsOverrides(state)` (state seam, not a caller argument; nothing writes it). |
| Engine ranking math | `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives`, `#elevatorQueueThroughput`, `#elevatorQueueWaitHours`, `#elevatorDryingFeeCents`, `#elevatorMoistureDisposition` | Per buyer: disposition (`accept`/`dry`/`reject`), moisture discount report (not deducted — settlement does not charge it), drying fee from `elevator_drying_fee_cents_per_bu_per_point` midpoint, transport = `distanceKm × PROVISIONAL_FREIGHT_CENTS_PER_KM × truckLoads`, queue idle from `elevatorQueueThroughput(queuedBu, quantity, 500 bu/h, 10 h)`; sorts by `netRevenueCents` desc, then wait hours, then id. |
| Moisture / drying / shrink | `elevator.ts#elevatorMoistureDisposition`, `elevatorDryingFeeCents`, `elevatorScaleShrink`; catalog grain-handling profiles | Gate/reject at `elevator_severe_moisture_pct`, drying above `elevator_drying_gate_pct`. |
| Freight | `src/farmbench/engine/freight.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM`, `#TRUCK_PAYLOAD_SHORT_TONS`; `logistics.ts#haulDistanceKm` | Distance from a fixed provisional map (`spot_elevator`/`elevator` 18 km, `coop_contract` seeded neighbour distance or 28 km, `processor` 42 km, `feed_mill` 24 km, `food_hub` 35 km, `direct_csa` 12 km). |
| Competitor bookings | `logistics.ts#competitorQueueBuForDay`, `src/farmbench/engine/competitor-arena.ts` | NPC arena occupancy for the absolute crop day; the helper has a `dest` filter that excludes non-shared receiving keys, but two callers do not pass `dest` (see EM-03). |
| Realized price / ticket | `elevator.ts#destinationRealizedPriceCents`, `#buildSettlementTicket` | `realizedPrice = round(marketQuote) + round(premium/quantity) + round(basis/quantity)`; a preview ticket is built with `dryingFeeCents` and `discountCents` and the queue idle cost. |
| Observation | `get_elevator_matrix` result; `buildObservation.salesSlices.elevator` | Per-buyer ranking plus per-destination capacity readout; the observation `elevator` slice carries slot/day/queue numbers. |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | Registered once and phase `*`. The closed hand-written schema lacks `crop_id` (handler accepts it) and no `moisturePct`; all other handler args (`crop`, `lot_id`/`lotId` via alias expansion, `quantity`, `bushels`, `quantity_bu`, `dest`, `destination`) are admitted. |
| Reachable | Pass | No prerequisite/cash/phase gate. Any farm can call it at any phase. |
| Executed | Pass | The handler does not mutate state. A caller-supplied `moisturePct` is not settlement truth: the number comes from the lot or catalog midpoint; the response echoes `ignoredArgs` when it differs (unreachable through the closed schema). |
| Effective | Partial | Ranking is driven by engine market price + state standing basis + catalog premium − drying − transport − queue. It does **not** model grade discount, cracked/mixing/inspection dockage, certification premium or the malting/IP lines; those are applied only at settlement. |
| Observable/recoverable | Pass | Every offer prints its own net, disposition, per-bushel premium/basis, drying, freight, queue and remaining capacity; errors (`UNKNOWN_LOT`, `VALIDATION_ERROR` with `available`) are specific and non-destructive. |
| Settled & durable | n/a | Read-only. |

## Rank arithmetic (worked from source)

For one lot of `Q` bushels of `crop` at market quote `P`:

```
for each eligible channel c:
  premium(c)  = channel.price_premium_pct ? round(P * pct / 100) : 0   (or state override)
  basis(c)    = round((standing[c] - 70) * 2)                            (default 0)
  gross       = Q * P + Q * basis + Q * premium
  drying      = elevatorDryingFeeCents(Q, moisture, dryingGate, midpoint rate)
  transport   = round(distanceKm(c) * PROVISIONAL_FREIGHT_CENTS_PER_KM * truckLoads(Q))
  queueIdle   = round(elevatorQueueWaitHours(queuedBu(c), 500) * 4_500)
  net(c)      = max(0, gross - drying - transport - queueIdle)
sort by net desc, then queueWaitHours asc, then buyerId
```

`destinationRealizedPriceCents` then re-derives `realizedPrice = round(P) + round(premium/Q) + round(basis/Q)` for the chosen buyer and `buildSettlementTicket` prints `gross = round(Q * realizedPrice)` minus line items.

## Findings affecting this stage

- **EM-03 (Medium, shared queue leakage).** `logistics.ts#unifiedReceivingQueue` calls `competitorQueueBuForDay(state, state.clock.day)` without a `dest` argument, and `rankHaulDestinations` does the same for its `occupancyShare`. `competitorQueueBuForDay(state, day, dest)` has a `SHARED_ELEVATOR_RECEIVING_KEYS` filter that only applies when `dest` is passed, so NPC elevator backlog is added to `coop_contract`, `processor`, `food_hub`, `direct_csa` and other non-elevator destinations even though those receivers have their own bands. Consequence: the chosen buyer's `queueWaitHours`/`queueIdleCostCents` for a non-elevator sale can be inflated, and `settle_elevator` can return `DELIVERY_DEFERRED` because of an unrelated elevator queue. `remainingReceivingBu` and the booking gate do pass `dest`, so the matrix's `remainingCapacityBu` and its own chosen-buyer queue can disagree.
- **EM-04 (Medium, capacity vs throughput).** `schedule_delivery`/`scheduleHaulBooking` admit up to the receiving band (coop 6,000, processor 8,000 bu/day) but the shared `elevatorQueueThroughput` caps one offered load at 500 bu/h × 10 h = 5,000 bu. A booked 6,000-bu co-op load is accepted at booking and then `settle_elevator` returns `DELIVERY_DEFERRED` after the haul freight and handling fee have already posted. The matrix shows the 6,000-bu offer as ranked while the settlement gate cannot accepted it in one pass.
- **EM-05 (Medium, premium can drop at settlement).** `settle_elevator` recomputes `rankHaulDestinations` and passes offers to `destinationRealizedPriceCents` only `if ranked.some(o => o.buyerId === dest)`, else `[]`. Because `rankHaulDestinations` filters by *current* remaining capacity, a destination that has become full since the haul (another farm booking, higher NPC occupancy) drops out and settles at the bare market quote with no premium/basis, even though the grain was physically hauled there under a valid booking.
- **EM-08 (Low, schema drift).** `get_elevator_matrix` schema omits `crop_id` although `invoke` reads `cropId`; the `moisturePct` echo branch is unreachable through the closed schema.

## What the ranking does not do

- It does not expose a public `rank_haul_destinations` tool (correct — only `get_elevator_matrix` is registered; `rankHaulDestinations` and `scheduleHaulBooking` are internal helpers).
- It does not accept caller basis, premium or discount as settlement truth: `deriveBuyerTerms` and the catalog own them, and `settle_elevator` echoes caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` into `ignoredArgs`.
- It does not estimate grade dockage/mycotoxin/inspection for a lot; only settlement applies those.

---

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** EM-03 (per-receiver NPC queue), EM-04 (receiving capacity = unloading throughput authority), EM-05 (booked destination keeps its premium/basis at settlement) and EM-08 (matrix schema `crop_id`/`moisturePct`) are implemented and unit-test-verified. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
