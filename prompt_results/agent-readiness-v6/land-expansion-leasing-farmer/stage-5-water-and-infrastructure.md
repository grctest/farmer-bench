# Stage 5 — Water and infrastructure

**Verdict:** Fully functional. Rights volume/flow, pumping energy, drainage/trafficability, failed assets, burst gates, repair costs and Night failures are wired with observable recovery paths.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Water rights / feasibility | `src/farmbench/engine/water-rights.ts#acquireWaterRight:209`, `#checkIrrigationFeasibility:360` | source-verified | pass |
| Winterisation / burst | `water-rights.ts#winterisationStatus:677`, `#burstPipeOutcome:709` | source-verified | pass |
| Tile drainage | `src/farmbench/engine/tile-drainage.ts#installTile:154`, `#repairTileBlowout:574` | source-verified | pass |
| Infrastructure assets | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight:1394`, `#infrastructureBlocksField:735` | source-verified | pass |
| Power | `src/farmbench/engine/power-system.ts#installGenerator:322`, `#advancePowerNight:232` | source-verified | pass |

## Complete trace

- **Exposed:** `buy_water_right`, `test_well`, `install_tile`, `winterise_irrigation`, `repair_burst_pipe`, `register/inspect/repair_infrastructure_asset`, `get_power_status`, `refuel_generator` registered once each.
- **Reachable:** rights require catalog availability/cash; burst pipe physically gates irrigation until repair.
- **Executed:** handlers mutate persisted seams; Night advances failures and pumping energy.
- **Effective:** rights volume/flow and energy units are state-derived; drainage changes trafficability; repair costs deterministic.
- **Observable/recoverable:** `get_water_status`/`get_infrastructure_status` expose failures with enabling tools; repair is non-destructive.
- **Settled/durable:** costs post once; failed assets persist; invariants bound ids.
- **Repeatable/economical:** repeat cycles work; payback not runtime-probed.
- No open finding in this stage.
