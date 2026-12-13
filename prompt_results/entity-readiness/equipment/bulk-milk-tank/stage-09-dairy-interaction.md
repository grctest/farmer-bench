# Stage 9 - Interaction with the dairy enterprise it serves

**Verdict: Partially functional** (source-verified; Medium observation gap).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Per-cow milk -> tank | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`; `src/farmbench/engine/livestock-cohorts.ts`; `registry-livestock` `milkUsedL` | source-verified |
| Tank tick | `dairy-operations.ts#dairyTankTick`, `#nextTankTempC`, `#tankDumpShare` | source-verified |
| Cooler failure warms +3 C/tick | `#nextTankTempC` (`coolerFailure`) | source-verified |
| Dump notice -> actual dumped volume and saleable loss | `#tankDumpNotice`; `dumpShare` applied to product units; `dumpedLbDay` in cohorts | source-verified |
| Full tank blocks milking | `registry-livestock` (`TANK_FULL`) | source-verified |
| Pickup -> quality grade -> cash | `src/farmbench/tools/livestock/registry-livestock-sales.ts`; milk pricing/quality gates | source-verified |
| Temperature disclosed in observation | `src/farmbench/engine/observe.ts#buildObservation` (`bulkTank`: `tankTempC`, `coolingOk`, `dumpShare`) | source-verified |
| Headroom disclosed in observation | **absent** - only `get_machinery_status` publishes `milkCapacityL`/`bulkTankUsedL` | source-verified (gap) |

## Finding

- **BT-F01 (Medium)** - TANK-HEADROOM-OBS: `bulkTankObservation` (`src/farmbench/engine/dairy-operations.ts`) returns temperature, cooling flag and dump share but no fill/headroom. Pickup timing needs the fill level, which is only available per machine in the status tool, not in the primary observation.

## Notes

- Milk is not lost only as a log line: a dump reduces product units and is persisted as `dumpedLbDay`; no cash is minted from dumped milk.
