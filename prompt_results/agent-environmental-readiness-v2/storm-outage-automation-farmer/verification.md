# Verification — storm outage automation

## What was verified

- `report_grid_outage` is bounded by `MAX_OUTAGE_DAYS = 30`, guarded by
  `ALREADY_OUT`, and persists the power seam
  (`src/farmbench/engine/power-system.ts:111`, `227-299`;
  `src/farmbench/tools/registry/operations.ts:789-819`).
- `advancePowerNight` decrements the outage, burns and charges fuel, and
  restores the grid at zero (`power-system.ts:342-415`).
- `powerAvailable` requires grid up or a usable generator covering load
  (`power-system.ts:215-224`).
- `runNightAutomations` skips irrigation, other rules and assets when power is
  unavailable (`src/farmbench/engine/automation.ts:580-606`, `704-719`,
  `758-773`) and advances power after evaluation (`797`).
- Compound campaign `power_outage` steps are injected and cut the grid
  (`src/farmbench/engine/events.ts:426-429`, `733-744`, `866-904`,
  `1138-1148`; `weather-compound-disasters.ts:37-197`).
- `INCIDENT_PLAYBOOKS.power_outage` exists (`emergency-response.ts:84-100`).
- `report_grid_outage`/`get_power_status` are exposed
  (`operations.ts:783`, `823`).

## What was NOT verified

- No runtime probe; whether seed 42 produces an outage in 365 days is unknown.
- No measured fuel cost or season score.
- Automation resume timing across the outage-end night was read, not observed.

## Queries used

- `grep MAX_OUTAGE_DAYS|reportGridOutage|advancePowerNight|powerAvailable` (`*.ts`)
- `grep COMPOUND_DISASTER_CAMPAIGNS|INCIDENT_PLAYBOOKS|runNightAutomations` (`*.ts`)
- `grep GRID_OUTAGE_EVENT_IDS|STORM_OUTAGE_EVENT_IDS` (`engine/*.ts`)
- `grep armDisasterCampaign|compoundDisasterSchedule|activeCompoundDisasters` (`*.ts`)

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | H1, M1, L1 |
| committed-artifact | 0 |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. No model
provider, no dispatcher probe, no lat CLI.
