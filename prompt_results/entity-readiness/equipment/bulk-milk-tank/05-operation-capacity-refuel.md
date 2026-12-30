# Stage 5 — Operation, capacity, buffers and energy

**Status: partial (buffer and dump live; capacity over-run silently clipped).**
Evidence class: `source-verified`.

## The 2,000 L buffer

- `BULK_TANK_CAPACITY_L = 2000` (`src/farmbench/engine/dairy-operations.ts:451`).
- Occupancy is derived every collect from unsold `milk` inventory plus herd
  `productUnits` in litres (`bulkTankOccupancyLitres`, `dairy-operations.ts:477`);
  a sale frees space.
- `manage_dairy bind_tank` writes `herd.tankMachineId`; the collect gate
  (`registry-livestock.ts:1550-1590`) finds the bound (or first delivered)
  `bulk_tank` machine and compares `usedL > tank.milkCapacityL`, returning
  `TANK_FULL` with `enablingTool: 'sell_product'`.
- `dairyTankTick` and occupancy share the same persisted `herd.productUnits` +
  inventory source, so the 2,000 L figure is a real buffer, not a catalog-only
  number.

## Pickup / sale

Milk is not a "pickup work order"; the agent collects with
`manage_livestock action=collect productId=milk` (creates the milk lot), then
sells through `sell_product` with `productId: 'milk'`. The processor outlet
schedules a pickup record (`pickupDay` in the sale response). The sale gate
(`registry-livestock-sales.ts:1029-1160`) applies live `milkOutletBlock`:
temperature dump share, SCC rejection, lots blocks, antibiotic screen and the
shared outlet ceiling.

## Cooler failure, dump and energy

- Cooler failure source: `cooler_failure` event in the events catalog, or
  `!powerAvailable(state)` (`livestock.ts:422`). When active, `nextTankTempC`
  adds +3 °C/tick and disables removal.
- At 9 °C (`dumpShare >= 1`) the Night tick:
  - zeroes `herd.productUnits` (`livestock-tick.ts:1831`);
  - emits a `COOLER_FAILURE` / `WARM_TANK` notice (`tankDumpNotice`, `:612`);
  - posts a `losses`/`livestock_sales` journal entry for
    `dumpedMilkLossCents` (`livestock-tick.ts:631-655`).
- Cooler service is paid (`service_cooler` 4,500¢), emergency cooldown
  `cool_tank` 900¢; both post through `payCost` to the ledger.
- Tank power draw is implicit (no separate utility line per tick); the prompt's
  "charge any power or service cost through the ledger" is only met by the paid
  service/cool actions.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_dairy`, `manage_livestock collect`, `sell_product`, `manage_storage`/`get_inventory`. |
| Reachable | Pass | Requires delivered tank + dairy herd + milk in bucket. |
| Executed | Pass | Tick computes temperature; dump posts ledger and clears state. |
| Effective | Pass | Dumped milk is removed and a loss entry exists (see F-TANK-07 on its P&L sign). |
| Observable | Partial | Temperature + dump share published; fill/headroom missing (F-TANK-06). |
| Recoverable | Partial | `cool_tank`/`service_cooler` work; capacity over-run is not refused (F-TANK-02). |
| Settled | Pass | Ledger entries integer cents; temperature persists across ticks. |

## Findings

- **F-TANK-02 (Medium):** capacity check only rejects when *current* occupancy
  is above capacity; production accrues into the herd bucket unchecked and
  `finalizeHerdTick` silently truncates at the capacity.
- **F-TANK-07 (Low):** the dump entry debits `losses` and credits
  `livestock_sales`; both change the same amount so P&L is neutral.
- **F-TANK-06 (Medium):** headroom is not in observation.
