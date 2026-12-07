# Stage 02 - Work enabled and compatibility

**Stage question:** Are construct and milk-storage operations reachable with one registry entry, a correct domain/phase, an exported schema and a dispatcher-normalized handler; does `checkMachineConfigure` bind the tank to a herd and a milking source; does 2,000 L cap what is held; does an over-capacity delivery queue or reject with an actionable path?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| `bind_tank` requires a `bulk_tank` machine and serviceability | `src/farmbench/tools/registry/animal-care.ts` lines 1973-1999 (`manage_dairy`) | source-verified | Confirmed |
| Serviceability = delivered, not out of service, not grounded | `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` (lines 451-459) | source-verified | Confirmed |
| Binding stamps `tankMachineId` on the herd | `src/farmbench/tools/registry/animal-care.ts` lines 2000-2015 | source-verified | Confirmed |
| Capacity constant is 2,000 L | `src/farmbench/engine/dairy-operations.ts#BULK_TANK_CAPACITY_L` (line 388) | source-verified | Confirmed |
| Over-capacity collection rejects `TANK_FULL` with an enabling tool | `src/farmbench/tools/livestock/registry-livestock.ts` lines 1541-1570 | source-verified | Confirmed |
| Capacity read from the persisted machine field | `milkCapacityL` stamped at purchase (`machinery.ts` line 1186) | source-verified | Confirmed |
| Milking source is the herd's milk flow | `src/farmbench/engine/livestock-tick.ts#productUnitsPerHead` | source-verified | Confirmed |
| Power/hp gate is not applicable (self-propelled, no required power) | `equipment.json` bulk_tank row (`required_power_hp: null`) + `checkMachineConfigure` (`src/farmbench/engine/machinery.ts` lines 896-910) | source-verified | Confirmed |

## Trace

`manage_dairy {action:'bind_tank', herdId, machineId}` -> herd lookup (dairy only) -> tank lookup by `equipmentId === 'bulk_tank'` -> `bulkTankServiceable` -> `tankMachineId` stamp. Milk collection (`collect_product product=milk`) -> `bulkTankOccupancyLitres` over inventory + herd buckets -> compare against `tank.milkCapacityL` -> `TANK_FULL` with `enablingTool: 'sell_product product=milk'` if over, else attach `milkUsedL` and proceed.

## Source-verified specifics and gaps

- There is no work order for milk storage: the tank is bound to a herd and its capacity is enforced at collection. The prompt's "construct and milk-storage operations" therefore resolve to `bind_tank` + the collection gate, both live.
- The 2,000 L cap is not catalog-only: it is copied to `milkCapacityL` and compared against persisted occupancy (source-verified).
- `checkMachineConfigure` is not the binding seam for a self-propelled specialist; the herd binding is. This is prompt drift, not a gap.
