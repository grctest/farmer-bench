# 53 - The solar-wind-electricity farmer

Narrow sales lens: **energy revenue, capital, weather link and decommission liability**. This audit traces whether an agent can convert a field to solar/wind, settle contracted revenue through the public tool, and see weather change the settled amount versus a flat contract.

## Verdict

**PASS WITH FINDINGS** - conversion, weather-linked settlement and decommission discharge are all real and tool-reachable. The prompt's premise of a flat, weather-free contract is stale: settlement consumes daily solar radiation and wind. One Medium (annual settlement has no due-day gate) and two Low issues remain.

- Technical result: `convert_field_to_energy` books capital + a 10% decommission payable and a structure/site; `settle_energy_contracts` meters each site once per site-year from the season's solar irradiation and wind resource, pays `max(contracted floor, contracted kWh x tariff)` to cash, and routes the export share to the power-export meter; `retire_enterprise` discharges the liability before removing the asset.
- Economic result: **not established** - no dispatcher probe or fixed-seed year was authorized. Runtime not re-probed.

## Resolved premise

- Settlement is weather-linked: `settle_energy_contracts` builds `solarMjSeasonTotal` and `windMultiplier` from `regimeWeatherForDay` -> `weatherForRunDay` (`src/farmbench/tools/registry/diversification.ts:56-83,262-300`), and `settleEnergyContracts` computes kWh from them (`src/farmbench/engine/diversified-enterprises.ts:855-940`).
- There is still a contracted floor of 40% (`ENERGY_CONTRACTED_FLOOR_SHARE`, `diversified-enterprises.ts:105`), so revenue is `max(floor, metered)` rather than purely flat.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Weather signal | [stage-2-weather-signal.md](stage-2-weather-signal.md) |
| 3 Conversion | [stage-3-conversion.md](stage-3-conversion.md) |
| 4 Economics | [stage-4-economics.md](stage-4-economics.md) |
| 5 Settlement | [stage-5-settlement.md](stage-5-settlement.md) |
| 6 Tools | [stage-6-tools.md](stage-6-tools.md) |
| 7 Liability | [stage-7-liability.md](stage-7-liability.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Design docs used

`lat.md/enterprise-economics.md` (energy enterprises, lifecycle), `lat.md/land-water.md#Farm utilities`, `lat.md/weather.md`, `README.md`.
