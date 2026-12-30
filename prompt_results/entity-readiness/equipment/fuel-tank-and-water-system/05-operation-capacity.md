# 5. Operation and capacity.

## Scope

Fuel and water are consumed continuously over the season. Verify each `machineFuelBurnL` debits the persisted tank, refusals occur at the 5 L reserve, `scheduleFuelDelivery` queues a dated next-morning activation rather than instantly minting litres, and one delivery cannot be claimed twice. Verify water consumption and heated-trough operation consume energy/labour through a reachable work order, and a rejected operation leaves levels and cash unchanged.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Burn debits the persisted machine tank | `machinery-system.ts:412` `burnL` → `fuelBurnAgainstReserve(machine.fuelTankL, burnL)` written back to `machines` | source-verified | Passes |
| Refusal at 5 L reserve | `fuelBurnAgainstReserve`: `usable = max(0, before - 5)`; `dry = requested > usable` | source-verified | Passes. The active work order is paused with `machine refuel — tank dry` |
| `scheduleFuelDelivery` queues a dated next-morning activation, not instant litres | `machinery-logistics.ts:1250`: writes `scheduled: fuel_delivery` with `dueDay = day+1`; no lot minted | source-verified | Passes |
| One delivery cannot be claimed twice | `deliverDueFuel` removes the scheduled item after posting and skips an existing `inventoryLotId`; `uniqueNoticeId` keeps lot ids unique | source-verified | Passes |
| A rejected operation leaves levels/cash unchanged | handlers return the input `state` on every early refusal (`VALIDATION_ERROR`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS`, `FUEL_CONTAMINATED`, `NO_DELIVERY_*`); no partial `next` is returned | source-verified | Passes on the inspected paths |
| Delivery shortfall fills only the shortfall | `refuel` yard branch: `fromYard = min(fill, yardStock)`, `shortfall = fill - fromYard`; schedules only `shortfall` | source-verified | Passes |
| Water consumption is continuous | `herdSufficiency` derives `waterSufficiency` from `herd.waterReserveL * waterAvailability / need`; `herd.waterReserveL` is drawn down by the herd tick | source-verified | Passes for the water reserve |
| Heated trough consumes energy/labour | `installTroughHeater` posts a one-off 3500c repair/cash charge; no nightly energy debit or labour order | source-verified | **Partial** — purchase cost only, no recurring resource (FTW-05) |
| Stock-water refill consumes energy/labour | `manage_livestock action=water mode=fill` adds `quantityL` for zero cash/labour | source-verified | **Fails** — free refill (FTW-05) |
| `water_system` capacity respected | capacity 1 farmstead is never read | source-verified | Cosmetic (FTW-13) |

## End-to-end trace

- **Exposed**: `refuel` (yard and pump), `manage_livestock action=water` (`fill/test/treat/thaw/repair`), `manage_water_ops` (`trough/heater`), `scheduleFuelDelivery` via `refuel` with no machine id.
- **Reachable**: `refuel` and `manage_livestock` are available in `M/A/E` for the standard farm; `manage_water_ops` is `M/A/E`; a herd exists in the opening.
- **Executed**: work-order progress → `machineFuelBurnL` → 5 L floor draw → `dry` pause. Yard refuel → FIFO diesel draw → prepaid delivery. `deliverDueFuel` at morning → inventory lot.
- **Effective**: the burn drains only the machine tank; the yard inventory decrement is at refuel; the delivery is durable across ticks via `scheduled` state. Water reserve/availability scale production/health via `herdSufficiency`.
- **Observable**: `lowFuelReserveObservation` alerts; `buildObservation.fuel.pendingDeliveries`; water notifications `STOCK_WATER_FROZEN` / `WATER_SYSTEM_FAILED` / `STOCK_WATER_PUMP_FAILED`.
- **Settled**: refuel posts once; delivery posts once at order and once at arrival; water fill posts nothing (gap).
- **Repeatable**: a second delivery at day 365 is refused (`LIMIT_REACHED`); a second fill into the same herd is allowed only up to one day's need.

## Findings

- FTW-01 (Critical): a missing tank makes delivery fail the storage invariant.
- FTW-05 (Medium): free water and one-off heater cost.
- FTW-08 (Medium): heater/thaw does not clear a stale frozen-trough check.
- FTW-13 (Low).

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **partially functional** — fuel burn/reserve/delivery pass; water operations lack a recurring cost.
