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

## Enhancement pass

Re-derived every material claim from current source. No runtime probe; the fixed
setup above is recorded as runtime not re-probed.

- Re-verified: H1's core claim - `get_power_status` has no multi-day/season
  outage-cost projection (`operations.ts:855-890`); M1 - `extend` bound
  (`power-system.ts:284-286`) and undocumented forwarding (`operations.ts:787-795`);
  L1 - `powerAvailable` returns true without a power seam (`power-system.ts:215-217`).
- Corrected: H1 cited `powerSystemSummary`, which no longer exists; the current
  symbol at `power-system.ts:741-756` is `powerLoadSheddingPolicy`. M1's proposed
  cause cap is already implemented (`power-system.ts:278-283`).
- Could not verify: whether seed 42 produces an outage, measured fuel cost, or a
  season score (all require a dispatcher/season run, not authorized).
- Queries used: read `power-system.ts:90-330,330-450,720-799`,
  `tools/registry/operations.ts:760-894`, `automation.ts:480-620,690-812`,
  `events.ts:415-440,1130-1160`, `weather-compound-disasters.ts:30-60`;
  grep `powerSystemSummary`, `MAX_OUTAGE_DAYS`, `reportGridOutage`,
  `advancePowerNight`, `powerAvailable`, `runNightAutomations`, `power_outage`.
- Evidence classes: source-verified for H1/M1/L1; committed-artifact 0;
  runtime-probed 0 (runtime not re-probed); historical 0.
