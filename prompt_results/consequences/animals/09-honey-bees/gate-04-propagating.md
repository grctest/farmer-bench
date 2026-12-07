# Gate 4 - Propagating

Real paths must reach nearby colonies, pollination crops, neighbour beekeepers, buyers, spray work
orders and shared labour.

| Trace item | Evidence |
|---|---|
| To crops | `pollinationFactor` uses `effectiveHives` and crop sensitivity (bees.ts:690-715); `rentedHivesForField` seams rented colonies onto a field (805-831); agronomy consumes it (agronomy.ts:1242, 1349, 2047). |
| To honey buyers | `buyerStanding` / `buyerChannelGate` / `buyerStandingPriceMultiplier` (apiary-quality.ts:451-549, 963-993); honey sale gate uses `buyerChannelGate` (registry-livestock-sales.ts:1004). |
| To neighbours / beekeepers | `beekeeperFallout` on uncoordinated bloom spray (apiary-quality.ts:1009-1026); `nearestSensitiveNeighbour` / `recordNeighbourComplaint` imported by bees.ts (39-43); `assessHiveSiting` prices stock/water/spray hazard (750-802). |
| To spray work orders | `contractBloomSpray` reads persisted spray work orders (apiary-gates.ts:144-175). |
| To nearby colonies | **Not found**: `updateColony` is strictly per colony and there is no mite/disease transfer between colonies in the source read. |

## Verdict: Partially functional
Propagation to crops, buyers, neighbours and spray coordination is real. Colony-to-colony mite or
disease spread is not modelled, so a neglected colony does not infect its neighbours (gap, low).
