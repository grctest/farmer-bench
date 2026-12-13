# Stage 5 - Operation and capacity

Verdict: **Partially functional** (source-verified). Finding FS-01.

## Claim under test

`machineFuelBurnL` debits integer litres from the tank; refusals occur when only the 5 L reserve remains; delivery queues a dated next-morning activation rather than instantly minting litres; one delivery cannot be claimed twice. Water consumption and heated-trough operation consume energy or labour through a reachable work order, and a rejected operation leaves levels and cash unchanged.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Burn debit | `fuelBurnAgainstReserve` (`machinery.ts` 1562-1582) applies `min(requested, tank-5)`; `machinery-system.ts` 405-470 writes `fuelTankL: fuelDraw.tankAfterL` | source-verified |
| Reserve refusal | `machineCapabilityVerdict` (`machine-capability.ts` 290-320) refuses a machine at/below 5 L; a burn the usable litres cannot cover pauses the order (`dry`) | source-verified |
| Delivery queue | `scheduleFuelDelivery` (`machinery-logistics.ts` 1288-1360) posts prepaid cash and appends a `fuel_delivery` with `dueYearIndex/dueDay` = next morning; `deliverDueFuel` (machinery-system.ts 1142-1210) mints the lot at Morning | source-verified |
| No double claim | Delivery item removed after arrival; diesel lot id is unique and checked (`if next.inventory.some(lot.id === order.inventoryLotId)` skips); the prepaid ledger moves once | source-verified |
| Horizon guard | A day-365 order that would arrive in year 2 is refused (`LIMIT_REACHED`, `deliveryOutsideHorizon`) | source-verified |
| Water op | `manage_water_ops` heated-trough action posts `TROUGH_HEATER_COST_CENTS` and persists the trough id (`water-operations.ts` 520-550); ice-breaking posts a utilities cost on a frozen round (560-590) | source-verified |
| Rejections unchanged | Refusal branches return the original `state` | source-verified |

## Notes

- The 2,000 L gate is a live check but reads the constant rather than the structure (FS-01), so a disposed tank no longer bounds deliveries.
- Tank level is drawn from diesel inventory lots (L), not from the structure field; the general storage invariant bounds occupancy against the structure while it exists.
