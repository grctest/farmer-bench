# Stage 1 - Orientation

**Question:** do observation and market reads expose each buyer's basis, freight and occupancy before a sale?

## What works (source-verified)

- `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:798-946`) returns, per ranked destination: disposition, net revenue, premium and basis per bushel, moisture discount, drying, transport cost, queue wait, queue idle cost, accepted/deferred bushels and remaining receiving capacity; it also prints the chosen buyer's realized price and ticket lines.
- The observation elevator slice exposes arena slots (capacity, booked, farm booked, available), receiving hours, handling, freight and queue rate when the arena exists (`src/farmbench/engine/observe-views.ts:1497-1532`); the sales slice exposes each lot's grade discount rate, buyer standing multiplier, net quote and dockage preview (`:855-951`); the buyer-standing slice exposes price/terms multipliers per counterparty (`:1305-1322`).
- `get_elevator_slots` reports shared capacity (`src/farmbench/tools/registry/foundation.ts:220-229`, `:994-1013`).
- All of it is state-derived: basis comes from persisted standing and the catalog premium; freight from published constants (`logistics.ts:331-391`, `:443-537`).

## What is broken or missing for an agent

### N33-03 - Occupancy and remaining capacity disagree across readouts

`remainingReceivingBu` ignores NPC occupancy and the arena farm reservation (`logistics.ts:154-169`), `get_elevator_slots` ignores farm reservations (`foundation.ts:998-1011`), the observation slice includes both (`observe-views.ts:1508-1521`), and the booking gate includes farm + NPC (`logistics.ts:1354-1357`). The ranking filters destinations on the first readout (`:481-489`), so it can rank a buyer the booking gate then rejects.

**Fix:** one `remainingReceivingBu` authority used by the matrix, observation, slot report and gate; decide whether NPC occupancy is per buyer or shared.

## Evidence

- Source symbols: `rankHaulDestinations`, `remainingReceivingBu`, `receivingDestinationCapacities`, `elevatorSlotReport`.
- Live-caller chain: `get_elevator_matrix` (`logistics.ts:842-940`) -> `rankHaulDestinations` -> `remainingReceivingBu`.
- No dispatcher probe was run.
