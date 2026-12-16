# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_power_status`, `get_automation_status`, `get_infrastructure_status`, `get_machinery_status` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - grid state, generator kW/fuel, load, asset condition project from state |
| Observable/recoverable | Pass - alerts name service/refuel tools |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Power status publishes installed switch condition | `src/farmbench/engine/power-system.ts` status path (prompt note: fixed) | SV |
| Generator reserve hours are projected from fuel and load | `#generatorReserveHoursForState` | SV |
| Paused automation assets are published | `src/farmbench/engine/automation-assets.ts#pausedAutomationAssetsForState` | SV |
| Automation status projects rule/asset/exchange truth | `src/farmbench/engine/automation-assets.ts#automationRuleAssets`, `#AUTOMATION_ASSET_EFFECTS`, `#AUTOMATION_EXCHANGE_CAPABILITIES` | SV |

## Trace

- Tools: read-only.
- Availability: none.
- Mutation: none.
- Night: power and automation passes.
- Persisted state: power seam, automation assets, infrastructure.
- Observation: status slices.
- Ledger/NAV: none.
- Rejection: unknown ids.

## Notes

The status tools are the only way to see generator reserve and paused assets before an outage.
