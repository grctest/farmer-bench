# Stage 5 - Water and infrastructure

Water rights, tile drainage, infrastructure assets and power must gate real field work with deterministic costs and recovery paths.

## Trace

- **Exposed.** `buy_water_right`, `get_water_status`, `test_well`, `install_tile`, `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe`, `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `get_power_status`.
- **Reachable.** Rights attach to a field; tile needs a field; infrastructure registration takes a catalog asset kind; repairs require a failed/due asset and cash.
- **Executed.** `acquireWaterRight` creates a field-scoped right with priority year, expiry, well flow and pump efficiency. `checkIrrigationFeasibility` gates volume/flow against the right. `installTile` adds a drainage system; `effectiveDrainageCoefficientMmPerDay` derates it for condition, blocked outlet and failed ditch/culvert/lane/entrance assets. `winterisationStatus` and `burstPipeOutcome` price the close-out and the burst; `clearBurstFromField` makes repair idempotent. `advanceInfrastructureNight` rolls failures and emits notices; `infrastructureBlocksField` blocks field work only for failed access/drainage assets.
- **Effective.** Water volume/flow, pumping energy, drainage trafficability, burst gates and failed assets change real field outcomes.
- **Observable.** Status tools publish rights, remaining volume, winterisation deadlines, failed asset ids/kinds, burst state and the repair tool.
- **Settled.** Purchases and repairs post through the ledger; the repair cost is lower than the avoided burst cost, and a second repair cannot charge twice.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Water right | `buy_water_right` | `acquireWaterRight` | right record | - | [[src/farmbench/engine/water-rights.ts#acquireWaterRight]] | source-verified |
| Feasibility | `irrigate_field` | `checkIrrigationFeasibility` | gate | - | [[src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility]] | source-verified |
| Winterise | `winterise_irrigation` | `winterisationStatus` | deadline state | Night | [[src/farmbench/engine/water-rights.ts#winterisationStatus]] | source-verified |
| Burst | `repair_burst_pipe` | `burstPipeOutcome` | stamp clear | - | [[src/farmbench/engine/water-rights.ts#burstPipeOutcome]] | source-verified |
| Tile | `install_tile` | `installTile` | drainage system | Night | [[src/farmbench/engine/tile-drainage.ts#installTile]] | source-verified |
| Infrastructure | register/inspect/repair | `advanceInfrastructureNight` | asset condition | Night | [[src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight]] | source-verified |
| Field block | work orders | `infrastructureBlocksField` | gate | scheduler | [[src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField]] | source-verified |

## Result

**Fully functional.** Rights, drainage, failed assets and burst gates are physical and recoverable with priced tools. Not runtime-probed.
