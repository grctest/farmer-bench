# Stages 1–3: catalog identity, canonical destination, free capacity

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified** unless labelled.

## Stage 1 — Catalog identity

| Item | Detail | Source (file:line) | Evidence |
|---|---|---|---|
| receiving band | `feed_mill` → 6,000 bu/day | `src/farmbench/catalog/data/grain-handling/receiving.json:24-28` | source-verified |
| capacity reader | `receivingCapacityBu(catalog, dest)` | `src/farmbench/tools/registry/logistics.ts:135-144` | source-verified |
| capacity table | `BUYER_RECEIVING_CAPACITY_BU` from the receiving catalog | `logistics.ts:119-125` | source-verified |
| caller capacity | no tool arg is read for capacity; booking uses the catalog value | `logistics.ts:686,1312` | source-verified |
| provisional | provenance "Provisional … estimate, confidence: low" | `receiving.json:3` | source-verified |

Trace: a caller cannot supply receiving capacity; the booking gate and the matrix both read the
catalog-derived band. **Gap L-01 (Low):** the feed-mill band itself is a low-confidence provisional
estimate with no calibrated throughput source.

## Stage 2 — Canonical destination

| Item | Detail | Source (file:line) |
|---|---|---|
| mapping | `CANONICAL_DELIVERY_DEST` buyer_id → receiving_key | `logistics.ts:237-240` |
| accessor | `canonicalDeliveryDest(dest)` | `logistics.ts:243-245` |
| booking key | `bookingDest = canonicalDeliveryDest(dest)` | `logistics.ts:666,1272` |
| booked sum | `bookedDeliveryBu` canonicalises again | `logistics.ts:539-555` |
| catalog rows | buyer_id === receiving_key for every row today | `receiving.json:5-30` |

Trace: every booked-delivery sum, the booking gate and the haul-booking consumption use the same
canonical key, so a booking cannot be split across aliases. The mapping is currently the identity
because the catalog uses the same id for both roles.

## Stage 3 — Free capacity

| Item | Detail | Source (file:line) |
|---|---|---|
| free space | `max(0, capacity − bookedDeliveryBu(farm))` | `logistics.ts:153-168` |
| matrix readout | `receivingDestinationCapacities` per receiving key | `logistics.ts:176-191,901-904` |
| booking gate | `booked + npcBooked + bushels > capacity` → `SLOT_FULL` | `logistics.ts:684-701,1310-1343` |
| competitor occupancy | `competitorQueueBuForDay` | `logistics.ts:289-297` |
| ranking filter | `remainingReceivingBu(...) >= quantity` | `logistics.ts:486-487` |

Trace: `remainingReceivingBu` reports capacity minus **farm** bookings only. The booking gate adds
`competitorQueueBuForDay`. So the matrix/ranking free-space figure and the enforced free space
differ whenever rivals occupy the shared slot.

**Gap L-02 (Medium):** the receiver can be advertised as open (matrix `remainingBu`, ranking filter,
per-offer `remainingCapacityBu` at `logistics.ts:920-924`) and then reject the booking with
`SLOT_FULL`. The prompt's literal L-02 wording ("ranking does not skip a zero-free-capacity
receiver") is **not reproduced** — the filter at `:486` does skip farm-full receivers — but the
competitor-blindness is the real, reproducible inconsistency.

**Stages 1–3 verdict: 1 and 2 fully functional; 3 partially functional (L-02).**
