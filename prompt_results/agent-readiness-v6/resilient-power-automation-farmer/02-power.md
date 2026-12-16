# Stage 2 - Power

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `buy_automation`, `report_grid_outage`, `refuel_generator` registered |
| Reachable | Pass - M/A/E, cash, scale gate |
| Executed | Pass (source) - outage stamped, fuel burned at Night |
| Effective | **Partial** - backup works without the transfer-switch asset (`M-39-1`) |
| Observable/recoverable | Pass - low-reserve notice, refuel tool |
| Settled/durable | Pass (source) - ledger and fuel integer |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Power is available with grid up, else a usable generator covering load | `src/farmbench/engine/power-system.ts#powerAvailable` | SV |
| Generator usability checks transfer flag, kW, fuel, infrastructure, asset condition | `#generatorUsable` | SV |
| An absent transfer asset does not block usability | `#generatorUsable` (lines 148-156: returns true when no `generator_auto_transfer` asset exists) | SV |
| Outages are bounded night counts | `#reportGridOutage` | SV |
| Night advances outage and burns fuel | `#advancePowerNight` | SV |
| Purchase is enterprise-scoped and duplicate-rejecting | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | SV |
| Published registration kW/fuel | `#GENERATOR_REGISTRATION_KW`, `#GENERATOR_REGISTRATION_FUEL_L` | SV |

## Trace

- Tools: buy automation, report outage, refuel.
- Availability: cash, scale, generator.
- Handler mutation: assets, power seam, fuel.
- Night: `advancePowerNight`.
- Persisted state: power fields validated.
- Observation: reserve and outage notices.
- Ledger/NAV: capital and fuel.
- Rejection/recovery: out-of-scale, insufficient cash, duplicate asset.

## Notes

`M-39-1` (corrected polarity): because an absent transfer asset returns `true`, the agent gets automatic backup without buying the advertised `generator_auto_transfer`.
