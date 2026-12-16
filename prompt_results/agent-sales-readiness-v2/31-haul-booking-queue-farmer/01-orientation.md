# Stage 1 — Orientation

Question: do observation and market reads expose slot availability, queue depth and freight before
booking?

## What works

- **source-verified** `get_elevator_matrix` returns per-destination `capacityBu` and `remainingBu`
  (`receivingDestinationCapacities`, `src/farmbench/tools/registry/logistics.ts:180-191`), the ranked
  offers with `queueWaitHours`, `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu` and
  `remainingCapacityBu` (`logistics.ts:900-935`), plus the freight/realized price fields.
- **source-verified** Each ranked buyer owns a distinct receiving key (`canonicalDeliveryDest`) with
  its own capacity band from `src/farmbench/catalog/data/grain-handling/receiving.json`
  (`receivingCapacityBu`, `logistics.ts:135-144`).
- **source-verified** Haul distance is published per destination (`haulDistanceKm`,
  `logistics.ts:197-215`).

## What is missing for an agent

- **source-verified** Queue depth is shown as *remaining capacity* and a computed wait for the agent's
  own prospective load, not as a live list of waiting trucks; there is no persisted backlog the agent
  can inspect or join.
- **source-verified** Delivery slots (phases) are only enforced at booking time; the matrix does not
  show which phases accept deliveries for each destination.

Fix: publish the delivery-slot windows and the booking list per destination in the matrix.
