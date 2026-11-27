# Stage 7 — Power and load

**Verdict: Fully functional.** 3 kW is profile-derived and gated by grid/generator; outages return `power_unavailable`. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `automationLoadKw` sums profile powerKw of serviced assets | `src/farmbench/engine/automation-assets.ts:259-267` | source-verified |
| `automationLoadWithinBackup` checks generator ≥ load when grid down | `automation-assets.ts:270-274` | source-verified |
| `powerAvailable`/`generatorUsable` | `src/farmbench/engine/power-system.ts:155`, `:124` | source-verified |
| `power_unavailable` execution reason + notice | `src/farmbench/engine/automation.ts:545-560`, `:599-612` | source-verified |

## Full trace

- **Public tool / exact schema.** `report_grid_outage`, `buy_automation` (generator), `get_power_status` (`operations.ts:969`, `:996`).
- **Handler.** Rule execution refuses if grid down and backup insufficient; notice names `buy_automation`/`refuel_generator`.
- **Night caller.** `runNightAutomations` evaluates both rule-bound and bound-asset loops.
- **State + invariants.** `state.extendedSystems.power` persists.
- **Observation / alert.** `get_power_status` and `lowGeneratorReserveAlert` (`power-system.ts:605`, live caller `observe-views.ts:2866`).
- **Ledger / NAV.** Generator fuel/capital costs post through power tools.
- **Exact source symbols.** `automationLoadKw` `automation-assets.ts:259`; `powerAvailable` `power-system.ts:155`; `advancePowerNight` `:232`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- 3 kW comes from `AUTOMATION_ASSET_PROFILES.auto_feeder.powerKw`, not a caller arg. Pass.
- Agent sees load and enabling tools. Pass.
