# Stage 7 - Power and load

**Verdict: Partially functional.** The 6 kW gate is live; `report_grid_outage` arguments are broken (RM-M5).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| 6 kW rated draw | Pass | source-verified | `automation-assets.ts#automationLoadKw` (284-286) -> `power-system.ts#installedAutomationLoadKw` (159-166); profile `powerKw: 6` (`automation-profiles.ts:83`) |
| Backup check | Pass | source-verified | `#automationLoadWithinBackup` (296-298) = `#powerAvailable` (236-245) |
| Generator usability | Pass | source-verified | `#generatorUsable` (136-156) |
| Outage + insufficient backup | Pass | source-verified | `power_unavailable` and notice (`automation.ts:713-728`) |
| Load visible | Pass | source-verified | `get_automation_status` `totalLoadKw`/`backupCapacityKw`/`loadWithinBackup` (`operations.ts:814-816`) |
| Next enabling tool visible | Pass | source-verified | notice names refuel_generator/buy_automation (720-726, 774-780); `get_power_status` low-reserve alert (918) |
| `report_grid_outage` arguments | **Fail** | source-verified | handler reads `days`/`cause`/`extend` (`operations.ts:840-845`); `days` is filtered out of the provider schema (`registry.ts:347-368`) and `cause`/`extend` are absent from the closed validation key set (`validationSchemaFor`, registry.ts:242-261; `input-schema-fallbacks.json`) |

## Defect

**RM-M5 (Medium).** Same root cause and fix as the feeder audit AF-M4: declare `cause`/`extend` (and surface `days`) or delete the dead reads and the advertised `extend=true` sentence. Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count. Negative: `{days:0}` is still refused without state change.
