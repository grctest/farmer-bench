# Stage 5 - Water and infrastructure

Goal: water rights, well tests, tile install, winterisation, burst repair, infrastructure register/inspect/repair/status, power status; rights volume/flow, pumping energy, drainage/trafficability, failed assets, burst gates and Night failures.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `buy_water_right`, `get_water_status`, `test_well`, `install_tile`, `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe`, `register/inspect/repair_infrastructure_asset`, `get_infrastructure_status`, `get_power_status` | committed-artifact |
| Reachable | pass | needs cash; well capacity compared with a catalog-derived baseline | committed-artifact |
| Executed | pass | `installTile` adds a system, `advanceInfrastructureNight` rolls failures, `advancePowerNight` models outages | committed-artifact |
| Effective | pass | `wellCapacityMm` is the single transient drought discount; `effectiveDrainageCoefficientMmPerDay` scales for condition and failed assets; burst physically gates irrigation until repaired | committed-artifact |
| Observable / recoverable | pass | `infrastructureFieldGate` names failed asset ids, kinds and repair tool; `repair_burst_pipe` clears the stamp and posts the cost once | committed-artifact |
| Settled / durable | pass | winterisation 6,000 c vs burst 65,000 c and a 21-day irrigation ban; costs engine-owned | committed-artifact |

## Trace

- Tools: the water/infrastructure group above.
- Owner symbols: `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#checkIrrigationFeasibility`, `#winterisationStatus`, `#burstPipeOutcome`; `src/farmbench/engine/tile-drainage.ts#installTile`, `#repairTileBlowout`; `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`, `#infrastructureBlocksField`.
- Invariants: `assertDrainageState` (trafficability gain 0..0.25), water bounds (`usedMl <= annualLimitMl`).

## Findings

None confirmed.
