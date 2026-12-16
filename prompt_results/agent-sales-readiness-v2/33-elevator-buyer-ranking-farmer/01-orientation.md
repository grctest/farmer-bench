# Stage 1 — Orientation

Question: do observation and market reads expose each buyer's basis, freight and occupancy before a
sale?

## What works

- **source-verified** `get_elevator_matrix` returns, per destination, the ranked offer fields
  (`buyerId`, `netRevenueCents`, `basisCents`, `premiumCents`, `queueWaitHours`,
  `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu`, `remainingCapacityBu`) plus the chosen
  destination's realized price, freight, queue and ticket lines
  (`src/farmbench/tools/registry/logistics.ts:900-935`).
- **source-verified** Per-destination capacity and remaining room are published
  (`receivingDestinationCapacities`, `:180-191`), and haul distance per destination (`:197-215`).
- **source-verified** NPC occupancy is visible: the shared elevator slot report is exposed with booked units by owner (`competitor-arena.ts:210-240`, surfaced through the market/competitor read).

## What is missing for an agent

- **source-verified** The matrix shows the *derived* basis per buyer but not why it differs (standing × catalog premium); there is no per-buyer standing readout in the same payload.
- **source-verified** Occupancy is shown as booked units, not as the queue-ahead the ranking actually uses (`occupancyShare` is an internal transform, `logistics.ts:490-500`).

Fix: include per-buyer standing and the queue-ahead bushels used in the ranking.
