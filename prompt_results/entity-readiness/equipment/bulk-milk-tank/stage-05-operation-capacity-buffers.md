# Stage 5 - Operation, capacity, buffers and energy

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| 2,000 L buffer fills from real milk | `src/farmbench/tools/livestock/registry-livestock.ts` (`milkUsedL`, `bulkTankMachine`) | source-verified |
| Full tank blocks deliveries | registry-livestock (`TANK_FULL`) | source-verified |
| Buffer empties on pickup or dump | pickup/sale path (`src/farmbench/tools/livestock/registry-livestock-sales.ts`); dump share reduces collected milk (`src/farmbench/engine/dairy-operations.ts` line ~976) | source-verified |
| Shared persisted volume | registry-livestock `milkUsedL` is the same field status publishes (`bulkTankUsedL`) | source-verified |
| Cooler failure changes state and raises a notice | `src/farmbench/engine/livestock-tick.ts` (`tankDumpNotice`), `dairy-operations.ts#tankDumpNotice` | source-verified |
| Dumped milk is not cash | `dumpShare` removes milk from product units; `dumpedLbDay` is recorded in `src/farmbench/engine/livestock-cohorts.ts`; no ledger credit is posted for a dump | source-verified |
| `storageCapacityAvailable` readout | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | source-verified |

## Notes

- Pickup timing is an economic decision readable from temperature and dump share; the missing piece is the fill/headroom in the observation (BT-F01, stage 9).
- Power/service costs for the cooler run through the maintenance ledger path (2% of value + 12,000 c at service), not an implicit free energy.
- No runtime cooling or dump was probed.

