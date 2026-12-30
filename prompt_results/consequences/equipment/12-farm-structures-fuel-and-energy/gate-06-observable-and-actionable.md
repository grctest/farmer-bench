# Gate 6 — Observable and actionable

Evidence class: **source-verified** (no runtime probe).

## Earliest observations, ids, deadlines and registered enabling tools

| Cause | Notice / alert | Id shape | Deadline | Enabling tool | Registered? |
|---|---|---|---|---|---|
| Storm/fire structure write-down | `STRUCTURE_STORM_DAMAGE` | `NOTICE-STRUCTURE-DAMAGE-<year>-<day>-<eventId>` | none | `repair_structure` | yes (`observe-alerts.ts:5610`, severity medium 5817) |
| Storm asset write-down | `INFRASTRUCTURE_FAILED` (night roll) | `NOTICE-INFRA-...`, `NOTICE-INFRA-KIND-...` | due day | `repair_infrastructure_asset` | yes (`observe-alerts.ts:5609`, high) |
| Flood exposure | `FLOOD_ASSET_DAMAGE` | machine/asset notice | next-night | `protect_flood_assets` | yes (`observe-alerts.ts:5612`, high) |
| Fuel tank leak | `FUEL_TANK_LEAK` | `NOTICE-FUEL-TANK-LEAK-<year>-<day>` | none | (none set — notice only) | not in code map (informational) |
| Fuel delivery | `FUEL_DELIVERED` | `NOTICE-FUEL-DELIVERED-<order>` | morning arrival | `get_machinery_status` | info |
| Fuel reserve low | `FUEL_RESERVE_LOW` | `lowFuelReserveObservation` | none | `refuel` (implicit) | `pow` code list; medium |
| Fuel cold start | `FUEL_GELLING_RISK` | alert from fuel draw | none | `refuel` | medium list |
| Grain bin failure | `INFRASTRUCTURE_FAILED` by kind | per-asset | due day | `repair_infrastructure_asset` | yes |
| Grain bin spoilage | `SILO_HEATING`, `WET_HOLDING_LIMIT` | per lot | none | `manage_storage` | yes |
| Incident (flood/fire/power) | `incidentAlerts` | `incident:<id>` | `deadlineDay` / `deadlineYearIndex` | `respond_to_incident` | yes |
| Grid outage | `GRID_OUTAGE_REPORTED`, `STORM_GRID_OUTAGE`, `OUTAGE_FUEL_EXHAUSTED` | per year/day/event | none | `refuel_generator` (exhausted) | medium list |
| Generator low reserve | `GENERATOR_LOW_RESERVE` | `power:low_reserve:<year>:<day>` | `runsOutDay` | `refuel_generator` | medium list |
| Greenhouse structure | `PROTECTED_STRUCTURE_FAILED` | `NOTICE-PROTECTED_STRUCTURE_FAILED-...` | none | `repair_structure` | yes (`observe-alerts.ts:5611`) |
| Greenhouse fault | `greenhouseAlerts` | `greenhouse:fault:<field>` | none | `manage_greenhouse action=service` | yes |
| Greenhouse humidity | `greenhouseAlerts` | `greenhouse:humidity:<field>` | none | `manage_greenhouse action=climate` | yes |
| Greenhouse pest | `greenhouseAlerts` | `greenhouse:pest:<field>` | none | `manage_greenhouse action=beneficials\|scout` | yes |
| Structure observation | `get_structure_status`, `structureStatus`/`derived views` | `structureId` | n/a | `repair_structure` | yes |
| Power/outage read | `get_power_status` | n/a | n/a | `refuel_generator` | yes |
| Water status | `waterSystemStatus` surfaced by get_herbs status / foundation | herd id | n/a | `water` tools | yes |

## Gaps

- **F-08 (Low):** `STRUCTURE_STORM_DAMAGE` notice body reports counts and the write-down total but
  not the damaged structure ids (`infrastructure-assets.ts:1610-1620`); the ids are only on
  `damagedIds` in the return value. The prompt asks for cause, ids and deadline; the notice names
  cause and count, no id list and no deadline.
- `FUEL_TANK_LEAK` is observable as a notice but carries no `enablingTool`; that is acceptable
  because the leak is a periodic cost rather than an actionable item (repair the tank to stop it).
- `lowGeneratorReserveAlert` is included in `observe-views.ts:7598` and the power status view.

## Evidence

`source-verified`: `observe-alerts.ts:5600-5830`; `infrastructure-assets.ts:1600-1630`;
`power-system.ts:914-937`; `greenhouse-climate.ts:806-870`; `emergency-response.ts:818-870`;
`observe-views.ts:7598,7631`.