# Stage 7 - Power and load

**Verdict: Partially functional.** The 2 kW gate is live; `report_grid_outage` arguments are broken (IC-M4).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| 2 kW rated draw | Pass | source-verified | `automation-assets.ts#automationLoadKw` (284-286) -> `power-system.ts#installedAutomationLoadKw` (159-166); profile `powerKw: 2` (`automation-profiles.ts:117`) |
| Backup check | Pass | source-verified | `#automationLoadWithinBackup` (296-298) = `#powerAvailable` (236-245) |
| Generator usability | Pass | source-verified | `#generatorUsable` (136-156) |
| Outage + insufficient backup | Pass | source-verified | tuning skipped; timer branch records `power_unavailable` + notice (`automation.ts:586-612,713-728` for non-irrigation)
| Load visible | Pass | source-verified | `get_automation_status` (operations.ts:814-816) |
| Next enabling tool | Pass | source-verified | notice names refuel_generator/buy_automation; `get_power_status` reserve alert (918) |
| `report_grid_outage` args | **Fail** | source-verified | handler reads `days`/`cause`/`extend` (operations.ts:840-845); `cause`/`extend` absent from the closed validation keys (`registry.ts:242-261`; `input-schema-fallbacks.json`); `days` filtered from the provider schema (347-368) |

## Defect

**IC-M4 (Medium).** Same root cause and fix as AF-M4/RM-M5: declare the keys (or an explicit schema) or delete the dead reads and the advertised `extend=true` sentence. Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count. Negative regression: `{days:0}` is refused without state change.
