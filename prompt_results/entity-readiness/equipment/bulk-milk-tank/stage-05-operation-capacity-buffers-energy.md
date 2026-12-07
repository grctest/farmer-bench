# Stage 05 - Operation, capacity, buffers and energy

**Stage question:** Does the 2,000 L buffer fill from real milk, block deliveries when full and empty only through pickup or dump; does the cooler-failure event change state and raise `tankDumpNotice`; is dumped milk removed from saleable inventory and recorded as a loss; is power/service cost charged to the ledger?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Occupancy derived from unsold milk lots + herd buckets | `src/farmbench/engine/dairy-operations.ts#bulkTankOccupancyLitres` (lines 414-439) | source-verified | Confirmed |
| Full tank rejects collection | `src/farmbench/tools/livestock/registry-livestock.ts` lines 1549-1570 | source-verified | Confirmed |
| Cooler-failure event is a real catalog event | `src/farmbench/catalog/data/events/events.json` line 113; `src/farmbench/engine/livestock.ts#isEventActive` (lines 393-397) | source-verified | Confirmed |
| Dump notice raised | `src/farmbench/engine/livestock-tick.ts` lines 613-628 (`tankDumpNotice`) | source-verified | Confirmed |
| Full dump zeroes saleable units | `src/farmbench/engine/livestock-tick.ts` line 1776; `productUnitsPerHead` (`tankDumpShareValue >= 1` -> 0) | source-verified | Confirmed |
| Dumped milk posted to losses ledger | `src/farmbench/engine/livestock-tick.ts` lines 631-650 | source-verified | Confirmed |
| Pickup empties the tank via sale | `sell_product product=milk` (registry-livestock-sales) | source-verified | Confirmed |
| Cooler service / cool-down are paid | `COOLER_SERVICE_COST_CENTS` 4,500; `COOL_TANK_COST_CENTS` 900 (`dairy-operations.ts` 294-296) | source-verified | Confirmed |
| No per-tick electricity/power charge | no tick-level power debit for the tank cooler found | source-verified | Gap |

## Trace

Milking -> `productUnitsPerHead` (dairy kg * 2.20462 lb/kg * dump-share haircut) -> herd `productUnits` -> Night `dairyTankTick` -> dump share -> `tankDumpNotice` + losses ledger at full dump -> `collect_product` -> `bulkTankOccupancyLitres` vs `milkCapacityL` -> inventory lot -> `sell_product` -> cash. Cooler mitigation: `manage_dairy service_cooler` (4,500 c, sized to ambient) / `cool_tank` (900 c).

## Source-verified specifics and gaps

- The dump is a genuine saleable loss: it zeroes held units and books the value to `losses`, not to cash (source-verified).
- A partial dump scales production by `(1 - dumpShare)`; a full dump zeroes it (source-verified).
- Power/energy is implicit: the cooler has no per-tick electricity debit; the only costs are the paid service/cool-down actions. The prompt's "charge any power or service cost through the ledger rather than leaving it implicit" is only partly met (Low).
