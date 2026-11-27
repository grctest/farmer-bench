# Stage 7 — Power and load

**Verdict: Fully functional.** 6 kW is profile-derived and gated; outages yield `power_unavailable`. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `automationLoadKw` sums profile kW for serviced assets | `src/farmbench/engine/automation-assets.ts:259-267`; `automation-profiles.ts:83` (6 kW) | source-verified |
| Backup capacity gate | `automation-assets.ts:270-274` | source-verified |
| `powerAvailable`/`generatorUsable` | `src/farmbench/engine/power-system.ts:155`, `:124` | source-verified |
| Outage notice + enabling tools | `src/farmbench/engine/automation.ts:552-558`, `:606-612` | source-verified |

## Full trace

- **Public tool / exact schema.** `report_grid_outage`, `buy_automation` (generator), `get_power_status`.
- **Handler.** Rule/asset execution refused when grid down and backup insufficient; notice names `buy_automation`/`refuel_generator`.
- **Night caller.** `runNightAutomations`; `advancePowerNight` after rule evaluation.
- **State + invariants.** Power state persists.
- **Observation / alert.** `lowGeneratorReserveAlert` live in `observe-views.ts:2866`.
- **Ledger / NAV.** Generator capital/fuel through power tools.
- **Exact source symbols.** `automationLoadKw` `automation-assets.ts:259`; `powerAvailable` `power-system.ts:155`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- 6 kW checked against grid or generator; agent sees load and next tool. Pass.
