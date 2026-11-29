# Findings and fixes — feed-mill receiving destination

Ranking: Critical 0, High 0, Medium 1, Low 1. Source-only; every finding **source-verified** unless noted **committed-artifact**; none runtime-probed. No source, test, catalog, config or `lat.md/` file modified.

## Open findings

### L-02 — `rankHaulDestinations` does not exclude zero-free-capacity receivers [Medium]

- **Evidence (source-verified):** `rankHaulDestinations` (`tools/registry/logistics.ts:435-527`) builds offers for every eligible catalog channel and passes `queuedBu = bookedDeliveryBu(canonical…) + competitorShare` to `elevatorBuyerAlternatives` (`engine/elevator.ts:585+`), which converts the queue to an idle-cost penalty but never drops a buyer whose `remainingReceivingBu` is zero. `remainingReceivingBu` (`:146-161`) and `receivingDestinationCapacities` (`:169-184`) are published in `get_elevator_matrix` (`:859`), and the booking gate enforces capacity with a specific `SLOT_FULL` code (`:642-659`). So a second truck routed purely by `rankHaulDestinations` can be aimed at a full receiver and only learns at booking; the "full receiver is skipped" expectation is met by observation + rejection, not by ranking.
- **Exact fix:** In `rankHaulDestinations`, filter out channels where `remainingReceivingBu(state, channel.id, context.catalog) < quantityBu` (or expose a `slotFull` flag on each offer and have planners skip it), while keeping the `SLOT_FULL` gate as the authoritative backstop.
- **Symbol targets:** `tools/registry/logistics.ts#rankHaulDestinations`/`#remainingReceivingBu`/`#receivingDestinationCapacities`; `engine/elevator.ts#elevatorBuyerAlternatives`.
- **Positive regression scenario:** With `feed_mill` full, a second truck's ranked list omits it and books the next open receiver in one pass.
- **Negative regression scenario:** A stale booking cannot reserve the same receiver twice; a booking at a full destination returns `SLOT_FULL` with the capacity numbers and no state mutation.

### L-01 — `feed_mill` receiving band is a provisional low-confidence estimate [Low]

- **Evidence (committed-artifact + source-verified):** `catalog/data/grain-handling/receiving.json:26-29` gives `feed_mill` a 6,000 bu/day band with the file's provenance stating "no calibrated daily throughput source was supplied. Source: estimate, confidence: low." `BUYER_RECEIVING_CAPACITY_BU` loads it at `logistics.ts:112-118`; `receivingCapacityBu` (`:128-137`) returns it verbatim and falls back to `ELEVATOR_DAILY_BU_CAP = 5000` for unknown destinations. No caller-supplied capacity is admitted, so the identity is state/catalog-bound; the concern is data confidence only.
- **Exact fix:** Replace the provisional band with a calibrated throughput source (or publish the confidence alongside `remainingBu` in `get_elevator_matrix` so agents can weight it); do not allow a tool argument to override it.
- **Symbol targets:** `catalog/data/grain-handling/receiving.json`; `tools/registry/logistics.ts#receivingCapacityBu`/`#receivingDestinationCapacities`.
- **Positive regression scenario:** A calibrated band replaces the estimate and both the matrix and the booking gate derive from the same value.
- **Negative regression scenario:** A caller-supplied `capacityBu` argument is ignored and the catalog band still governs the `SLOT_FULL` decision.

## Verified-present items (all source-verified)

- `feed_mill` is a distinct receiving key with its own band and 24 km distance (`receiving.json:26-29`; `logistics.ts:195,112-118`).
- `canonicalDeliveryDest` maps buyer id to receiving key; unknown ids keep their own key (`logistics.ts:230-238`).
- `remainingReceivingBu` and `receivingDestinationCapacities` disclose free space per receiver, consumed by `get_elevator_matrix` (`:146-184,859`).
- Booking enforces `booked + npc + bushels <= capacity` once on the canonical key with `SLOT_FULL` (`:642-659`).
- `rankHaulDestinations` prefers nearer/lower-queue/higher-net offers (`:435-527`; `elevator.ts:585+`).
- Settlement uses `engine/elevator.ts#buildSettlementTicket` (`:871`); NAV is `computeNav` (`scoring.ts`).

No runtime path was probed; no dispatcher success is claimed.
