# Stage 3 - Critical load

Goal: generator auto-transfer and fuel burn keep required chores alive on outage nights; a notice-only standby switch is a finding.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `buy_automation`, `report_grid_outage`, `refuel_generator`, `get_power_status` | committed-artifact |
| Reachable | pass | automation purchase gated by enterprise scale | committed-artifact |
| Executed | pass | `powerAvailable` treats grid supply or an automatic-transfer generator with fuel as available | committed-artifact |
| Effective | **partial** | `generatorUsable` returns `true` when no `generator_auto_transfer` automation asset exists, as long as `power.autoTransfer` is set (`src/farmbench/engine/power-system.ts:137-158`), so a generator without the automation asset can satisfy backup power; generator capacity/fuel still burn nightly | source-verified |
| Observable / recoverable | pass | power status publishes reserve hours and paused automation | committed-artifact |
| Settled / durable | pass | selling the generator clears capacity, fuel and transfer switch | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/power-system.ts#generatorUsable` (137), `#generatorInfrastructureFactor`, `#generatorReserveHoursForState`; `src/farmbench/engine/automation-assets.ts#pausedAutomationAssetsForState`.

## Findings

- **MEX-01 (Low)** `generatorUsable` accepts a generator with no `generator_auto_transfer` asset.
