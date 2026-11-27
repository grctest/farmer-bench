# Stage 5 — Water and infrastructure

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `buy_water_right`, `get_water_status`, `test_well`, `install_tile`, `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe`, `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `get_power_status` — one entry each (source-verified) |
| Reachable | Pass | Catalog water sources, real field, cash, infrastructure prerequisites (source-verified) |
| Executed | Pass | `checkIrrigationFeasibility` live at `field-work-irrigation-gates.ts:70`; `advanceInfrastructureNight` at `automation.ts:383`; `advancePowerNight` at `automation.ts:638` (source-verified) |
| Effective | Pass | `acquireWaterRight` writes rights/wells with flow, volume, energy and expiry; `installTile`/`repairTileBlowout` drive drainage/trafficability (source-verified) |
| Observable/recoverable | Pass | `NO_WATER_RIGHT`, burst/failed-asset gates and repair enabling tools (source-verified) |
| Settled/durable | Pass | `waterRightCapitalCents` in NAV (`scoring.ts:590`); infrastructure failures persist (source-verified) |
| Repeatable/economical | Pass | `winterisationStatus`/`burstPipeOutcome` deterministic repair costs; re-winterisation works (source-verified) |

## Trace

`acquireWaterRight` (`water-rights.ts:209`) derives right id from the field, sets `annualLimitMl`, `priorityYear`, expiry and a well with `capacityLpm`/pump efficiency/energy. `checkIrrigationFeasibility` (`:360`) rejects burst systems and missing rights before permit/well accounting. `advanceInfrastructureNight` (`infrastructure-assets.ts:1394`) and `advancePowerNight` (`power-system.ts:232`) have live Night callers; `infrastructureBlocksField` (`infrastructure-assets.ts:735`) gates field work. No runtime probe was run.
