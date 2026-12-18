# Findings and fixes — haul booking queue

**Verdict: FAIL for the 5,000-bushel elevator loop (not agent-ready); a narrow ≤1,000-bu co-op path and a ≤3,000-bu processor path partially work.**

Every finding cites either a `file#symbol` pair with its live-caller chain or a fixed-seed (`seed: '1'`) dispatcher probe from [probe-evidence.md](probe-evidence.md). No test suite was run.

---

## F1 [Critical] The NPC arena consumes the entire elevator day, so the agent gets zero 5,000-bu slots

- **Where:** `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (`bookedUnits = min(ELEVATOR_DAILY_CAPACITY_UNITS 5000, Σ competitorBookedUnits)`), `#competitorBookedUnits`, `src/farmbench/catalog/data/competitors/competitors.json` (35+20+55+10 = 120%), `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay`, `#schedule_delivery`.
- **Why:** the shipped NPCs reserve 120% of the 5,000-unit day, capped at 5,000 on every slot. `schedule_delivery` adds that 5,000 to the farm's own booked bushels against a 5,000-bu elevator band, so even 100 bu is refused. The same destination-agnostic 5,000 is charged against every receiving key, so the 4,000/2,000-bu buyers are unusable too; only processor (8,000), co-op and feed mill (6,000) keep headroom. The farm never gets the "five-thousand-bushel daily slots" the lens assumes.
- **Fix:** reserve agent headroom (cap NPC below the day, e.g. a published 60–70% share), or allocate NPC volume per destination; make `competitorQueueBuForDay` destination-aware. Add an invariant that at least one 5,000-bu destination has positive agent headroom on day 1. Derive the arena cap, the tool fallback and the catalog band from one published capacity constant instead of three copies (`competitor-arena.ts#ELEVATOR_DAILY_CAPACITY_UNITS`, `logistics.ts#ELEVATOR_DAILY_BU_CAP`, `receiving.json`).
- **Evidence:** probe-verified P1 (`schedule_delivery elevator 100 → SLOT_FULL`, booked 5,000, NPC 5,000, capacity 5,000); source-verified chain above.

## F2 [Critical] Queue wait is computed and reported but can never be charged, and it never delays a haul

- **Where:** `src/farmbench/engine/elevator.ts#elevatorQueueThroughput`, `#elevatorQueueCost`; `src/farmbench/tools/registry/logistics.ts#haul_load` (`queueIdleCents` reported, nothing posted), `#settle_elevator` (`DELIVERY_DEFERRED` before `queueCostCents` is posted); `src/farmbench/engine/market-system.ts` (no queue consumer).
- **Why:** `queueWaitHours = remainingQueueBu / rate` and `remainingQueueBu > 0` exactly when `processedQueueBu = 5,000`, i.e. when `acceptedOfferedBu = 0`. Any positive wait therefore means the load is fully deferred, and `settle_elevator` returns `DELIVERY_DEFERRED` before charging. A successful settlement always has wait 0 and cost 0. `haul_load` exposes the wait but does not post it. No backlog persists, no truck waits, and work-order hours come from field acres, not queue hours.
- **Fix:** either charge the queue idle cost when the haul is accepted (and persist it), or persist a per-destination backlog that actually delays settlement to a later day. Reject the haul when `acceptedOfferedBu === 0` instead of succeeding. Remove or wire the `queue_idle` ticket line.
- **Evidence:** probe-verified P2 (`haul queuedBu 6600, wait 3.2h, accepted 0, deferred 800` then `settle → DELIVERY_DEFERRED queuedBu 5800 wait 1.6h`), P3 (`settle → OK, queueWaitHours 0, queueCostCents 0`); source-verified arithmetic.

## F3 [High] `rankHaulDestinations` does not choose the booked buyer on the main path

- **Where:** `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`; callers `#getElevatorMatrix`, `#haul_load`, `#settle_elevator`; `#schedule_delivery` (never calls it); `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (the only binding path).
- **Why:** `haul_load` computes the ranking and then sets `dest = bookedBuyerId ?? ranked[0]?.buyerId ?? 'elevator'`; because a covering booking is mandatory, the booking's buyer always wins. `schedule_delivery` does not consult the ranking at all. Only `sell_spot scheduleHaul` actually books the top-ranked buyer. The ranking is a readout on the elevator path, not a decision.
- **Fix:** make `schedule_delivery` rank-aware (accept a lot or an offer), persist `rankedBuyerId` on every booking, and have `haul_load` refuse or explicitly acknowledge a booking that bypasses the ranked buyer.
- **Evidence:** probe-verified P2 (`dest: processor`, `rankedBuyerId: coop_contract` in the same haul result), P4 (`sell_spot scheduleHaul` chose `coop_contract`); source-verified caller chain.

## F4 [High] Capacity readouts advertise space the booking gate refuses

- **Where:** `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu`, `#receivingDestinationCapacities`, `#getElevatorMatrix`, `#schedule_delivery`; `src/farmbench/tools/registry/foundation.ts#elevatorSlotReport`; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`.
- **Why:** `remainingReceivingBu` subtracts only farm bookings, never `competitorQueueBuForDay`, while `schedule_delivery` subtracts NPC bookings. On seed 1 the matrix says elevator has 5,000 free and processor 8,000, but the gate allows 0 and 3,000. `get_elevator_slots` shows one shared slot (available 0) with no per-buyer bands, and its `availableUnits` also ignores `farmBookedUnits` that the observation slice subtracts. No readout shows the gate's effective capacity.
- **Fix:** subtract NPC occupancy in `remainingReceivingBu` (or print both gross and effective), publish per-destination bands with NPC and farm bookings in `get_elevator_slots`, and make all three readouts share one capacity function.
- **Evidence:** probe-verified P1; source-verified.

## F5 [High] A successful haul scheduling call returns a rejected tool result and stale order data

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`scheduleHaulBooking` branch), `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking`, `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (`DELIVERY_SCHEDULED`), `src/farmbench/tools/registry-types.ts#toolStatusForCode`.
- **Why:** `DELIVERY_SCHEDULED` is not in `ACCEPTED_TOOL_RESULT_CODES` (`OK`/`QUEUED`/`PARTIAL_FILL`) or in `INFORMATIONAL_TOOL_RESULT_CODES`, so the envelope is `ok: false, status: rejected` even though the booking and an active haul work order were committed. The returned order snapshot is pre-activation (`status: proposed`, `operatorId: null`) while committed state is `active`. The same branch never posts freight: `scheduleHaulBooking` creates and activates the work order, but only `haul_load` posts the `marketing`/`cash` freight entry, so the two ways to start a haul have different cash consequences.
- **Fix:** classify `DELIVERY_SCHEDULED` as accepted/queued (or return `OK` with a booking payload), return the post-activation order view, and post freight in `scheduleHaulBooking` with the same formula as `haul_load` (or route the sale through `haul_load`).
- **Evidence:** probe-verified P4 (`ok false status rejected code DELIVERY_SCHEDULED`, then `scheduled [DELIVERY-1]`, `WO-001 active`); source-verified.

## F6 [High] Haul work orders are planned as full field passes, not truck trips

- **Where:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `#planOperationCapacity`; `src/farmbench/tools/registry-work-order-zones.ts#acresForZoneCreate` (defaults to `field.acres`); `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`/`#chargedRoadKm`; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`.
- **Why:** a haul's acres default to the whole field and its hours come from implement width/speed, so an 800-bu truckload on a 40-acre field is a ~5.6-hour field operation (`acres 40`, `areaRateAcH 7.1166`, `totalDistanceKm 28.166` in P4) regardless of bushels or road distance. The generic `acres` fallback key can shrink it, but that is a field-area knob, not a truck-trip model, and is undocumented for hauling. Fuel/wear use that field-pass distance while freight uses the destination road distance. The destination table itself is triplicated (`logistics.ts#HAUL_DISTANCE_KM`, `task-assignments.ts#haulDistanceKmForDest`, `crop-haul.ts#RECORDED_HAUL_DISTANCE_KM`) and disagrees for the co-op: logistics resolves the seeded neighbour's 4.2 km for freight, while the CDL/fuel/recorded copies return 28 km. The truck is simulated as an implement over the field.
- **Fix:** plan haul duration from `truckLoadsForBushels(bushels) × roadDistanceKm / truckSpeed` (or an explicit load count), use one distance authority for freight, CDL, fuel and records, and do not require field-pass geometry for a storage-to-elevator move.
- **Evidence:** probe-verified P4 (order fields above) and P2 (completion over two phases); source-verified chain.

## F7 [High] One haul moves at most 892 bu while a day's band is 5,000 bu, with one truck slot and no throughput bound on booking

- **Where:** `src/farmbench/engine/crop-haul.ts#haulLoadGate` (`PAYLOAD_EXCEEDED`), `src/farmbench/engine/elevator.ts#truckCapacityBu`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (one `grain_truck_25t` → `trucks: 1`), `src/farmbench/tools/registry/logistics.ts#schedule_delivery`.
- **Why:** 25 short tons / 56 lb = 892 bu per call; a full 5,000-bu day would need six hauls (and even the 3,000-bu processor booking needs four) through a single truck slot, each consuming a full-field work order. `schedule_delivery` does not bound the booking by what the fleet can clear, so the agent can create a booking it cannot finish, and the unhauled remainder is hit by the 8c/bu miss.
- **Fix:** auto-split into loads, or cap a day's bookable bushels by `truckSlots × loadsPerTruck × payload`; publish the practical daily haul limit beside the receiving band.
- **Evidence:** probe-verified P5 (`2000 → PAYLOAD_EXCEEDED, capacityBu 892`), P2 (800 succeeds); source-verified.

## F8 [High] Settlement buyer provenance is not enforced

- **Where:** `src/farmbench/tools/registry/logistics.ts#settle_elevator` (`dest = requestedDest || lot.buyerId || ...`), `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (`buyerId: effectData.dest`), `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents`.
- **Why:** the received lot records the buyer it was hauled to, but settlement accepts any `dest` argument and prices/records that buyer. In P5 a lot hauled to `processor` was settled as `coop_contract`, earning a co-op premium and co-op standing; the receipt and the haul order disagree.
- **Fix:** make `lot.buyerId` authoritative and refuse a differing `requestedDest`; if a re-route is legitimate, add one explicit tool that rewrites the lot's buyer with an audit record.
- **Evidence:** probe-verified P5 (`received buyer processor`, `settle dest coop_contract`, `premium 9`); source-verified.

## F9 [High] The first missed delivery window *improves* the blended buyer standing

- **Where:** `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (`standing[buyer] ?? 70`), `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (average of reputation and delivery standing), `src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta`.
- **Why:** no delivery history reads as reputation alone (default 50), but the first miss is recorded against a 70 baseline. One miss (70 → 64) yields `round((50+64)/2) = 57`, with price 1.007 and terms 1.014 versus 1.0 before. Four misses are needed to fall below neutral.
- **Fix:** seed the miss baseline at the same neutral the read uses (50), or publish 70 as the neutral delivery score in both places; add a regression probe that a first miss cannot raise the score.
- **Evidence:** probe-verified P6 (`no history 50/1.0` → `after 1 miss 57/1.007`); source-verified.

## F10 [High] No fixed-seed 365-day evidence exists for the haul lens

- **Where:** `src/farmbench/runner/scripted-day-loop.ts` (only `sell_spot`, never `haul_load`/`schedule_delivery`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts#hasDeliveryInfrastructure`, `docs/reference/scripted-year-baseline.json` (referenced by `lat.md/validity-evidence.md`).
- **Why:** the committed reference year never creates an elevator ticket, so its three all-unprofitable seeds (−23.0M / −27.5M / −16.6M cents) say nothing about hauled grain. The only evidence for this lens is the multi-phase probes in this audit. A season-scale claim (value lands or not over 365 days) cannot be substantiated from the repository.
- **Fix:** add a committed fixed-seed haul-year artifact that exercises book → haul → settle → miss → standing, or extend the scripted reference year to include the elevator path. Until then, label the lens "unproven at season scale".
- **Evidence:** committed-artifact (the published baseline) + source-verified driver; not-run (full year) by compute constraint.

## F11 [Medium] Two booking lifecycles make the same window a miss on one path and not the other

- **Where:** `src/farmbench/tools/registry/logistics.ts#haul_load` (consumes the booking at invoke), `#scheduleHaulBooking` (leaves it), `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (removes on completion), `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`.
- **Why:** a `haul_load` haul that finishes late never misses because the booking is already gone; a `sell_spot scheduleHaul` haul that finishes late can be charged a miss and have its booking removed while the grain is en route.
- **Fix:** one lifecycle: stamp the due day on the haul order, consume the booking on verified arrival for both paths, and exempt in-progress hauls from the sweep.
- **Evidence:** source-verified; probe P2/P3 show the consumed-booking path.

## F12 [Medium] Delivery enforcement has two disagreeing predicates

- **Where:** `src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled` (returns true for `configId === 'standard'`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts#hasDeliveryInfrastructure` (does not check `configId`).
- **Why:** on a standard opening `sell_spot` disables enforcement (`noHaulInfrastructure`), while `haul_load`/`settle_elevator` report it enabled. After the first haul creates `state.elevator`, `sell_spot` flips to enforced mid-run. One rule, two answers, and a behavior change caused by an unrelated ticket write.
- **Fix:** one predicate for both callers; if direct sale is intended without an elevator seam, encode that explicitly instead of via `configId`.
- **Evidence:** source-verified; the scripted-year document's claim that it delivers is contradicted by this path (`lat.md/runner-scripts.md` vs code).

## F13 [Medium] `sell_spot` and `settle_elevator` price the same elevator lot against different buyers and queues

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`deliveryDest = ranked[0] || lot.storageStructureId || elevator`, queue = `bookedDeliveryBu − quantity`), `src/farmbench/tools/registry/logistics.ts#settle_elevator` (`dest = lot.buyerId`, queue = `unifiedReceivingQueue`).
- **Why:** after a haul, `settle_elevator` attributes the sale to the hauled buyer and the NPC-inclusive queue; `sell_spot` attributes it to the top-ranked buyer or the literal storage id and a booking-only queue. The same lot gets different standing, premium and queue numbers depending on the verb. The elevator path also applies standing twice to one price: `settledLotPriceCents` applies `reputationPriceMultiplier(score)`, then `settle_elevator` calls `applyReputationTermsToSettlement` and multiplies by `reputationTermsMultiplier(score)` again; `sell_spot` applies only the price multiplier.
- **Fix:** one destination/standing/queue resolver shared by both tools.
- **Evidence:** source-verified.

## F14 [Medium] A delivery booking has no pre-deadline alert

- **Where:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#scheduledDeadline`, `#dueYesterday`; `src/farmbench/tools/registry/logistics.ts#schedule_delivery`.
- **Why:** contract and specialty deliveries get deadline rows, but a `kind: 'delivery'` item appears only in `dueYesterday` after its day has passed. The agent learns about the 8c/bu miss penalty after it is charged.
- **Fix:** emit a `delivery_due` deadline (or alert) for every live booking with `haul_load`/`schedule_delivery` as enabling tools, and disclose the penalty in the booking result.
- **Evidence:** source-verified.

## F15 [Medium] The ranked net omits costs that the ticket bears, and the moisture discount is quoted but never charged

- **Where:** `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` (`discountCents` excluded from net), `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (no handling/shrink), `#settle_elevator` (no moisture discount).
- **Why:** the ranking's `netRevenueCents` cannot be reconciled to `settlementCents`: the 3c/bu handling fee, scale shrink and the moisture discount are missing. `get_elevator_matrix` prints a `discountCents` the agent will never be charged.
- **Fix:** include handling and shrink in the ranking, and either charge the moisture discount at settlement or remove it from the offer.
- **Evidence:** source-verified; P1 shows `discountCents` fields.

## F16 [Medium] The `delivery_miss:<buyer>` funds marker has no writer, so coop lateness and the standing miss penalty always read zero

- **Where:** `src/farmbench/tools/registry/community.ts` (`missKey` read/decrement), `src/farmbench/engine/buyer-standing.ts` (`deliveryMissFundsKey` read), `src/farmbench/engine/market-system.ts#deliveryMissKey`/`#deliveryMissPenaltyCents`, `src/farmbench/tools/registry/logistics.ts#settle_elevator` (clears the key).
- **Why:** grep finds readers and one decrement but no producer: `applyDeliveryWindowMisses` posts cash directly instead of writing the marker. `deliver_to_coop` therefore sees `missed = 0` and awards the on-time `+2` on every delivery, and `BuyerStanding.deliveryMissPenaltyCents` (used by `settledLotPriceCents`) is always zero. The miss-penalty half of the standing design is dead state.
- **Fix:** either write the marker where a window is missed and let settlement price/clear it, or delete the marker reads and award the coop `+2` from a real on-time predicate.
- **Evidence:** source-verified (grep over `delivery_miss:`/`deliveryMissKey`); P3 shows `missFunds {}` after a posted elevator miss.

## F17 [Low] `nextAvailableDay` points at a day that will be full when it arrives

- **Where:** `src/farmbench/tools/registry/logistics.ts#schedule_delivery` (8-day search), `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (`ELEVATOR_SLOT_DAYS = 7`).
- **Why:** only seven arena days exist, so day 8 has no NPC slot at opening and is reported free; the arena refreshes to 5,000 on every day.
- **Fix:** compute against the constant NPC level (or the full-year arena) and label the result provisional.
- **Evidence:** probe-verified P1 (`nextAvailableDay: 8` while day 1 is saturated).

## F18 [Low] Published elevator helpers have no live caller

- **Where:** `src/farmbench/engine/elevator.ts#elevatorSettlementCents`, `#selectElevatorBuyer`; `src/farmbench/validity/authority-map.ts` already classifies `elevatorSettlementCents` as `advisory-no-caller`.
- **Why:** they are reachable through the public barrels but settle nothing; an agent may mistake them for authorities. `selectElevatorBuyer` is not listed in the authority map.
- **Fix:** wire them into a real path or demote/remove them from the public surface and add the authority-map entry for `selectElevatorBuyer`.
- **Evidence:** source-verified (grep: only barrel exports and internal definition).

## F19 [Low] A partial elevator settlement blocks the remainder for the day

- **Where:** `src/farmbench/tools/registry/logistics.ts#settle_elevator`, `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`.
- **Why:** the ticket id is derived from lot + day + work order, not quantity; after a partial `quantityBu` settlement the remaining lot cannot settle again the same day (`ALREADY_SETTLED`).
- **Fix:** include the settled quantity in the ticket id or remove the partial-settlement argument.
- **Evidence:** source-verified.

---

## Verified working (source-verified unless noted)

- `schedule_delivery` and `scheduleHaulBooking` both enforce `band − NPC` capacity and reject overbooking with `SLOT_FULL` plus components (probe P1).
- **Corrected from the prior run:** `haul_load` *does* require a same-day booking covering the bushels (`SLOT_REQUIRED`) and consumes it only after work-order creation (P2 source + probe).
- Work-order completion moves grain into the elevator lot, posts the handling fee, increments tickets and is idempotent on the receipt lot id (`crop-haul.ts#applyHaulWorkOrder`, `#hasHaulReceipt`).
- Settlement rejects caller prices and settles at the engine quote (probe P5).
- Missed windows post a real `losses`/`cash` penalty and move standing on the Night path (probe P3).
- `getBuyerStanding` is one read for spot, direct, elevator, forward, auction, co-op and finished-good outlets, and the observation slice publishes its applied score/multipliers with an enabling tool.
- `elevatorQueueThroughput` is deterministic and live in ranking and queue-cost callers, even though its wait is never charged.
- Settlement reconciles the printed ticket to posted cash and fails closed on variance.
