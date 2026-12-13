# Stage 7 - Power and load

**Verdict: Partially functional.** The 3 kW load and power gate are live and consistent; the outage-reporting tool's argument surface is broken (AF-M4).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Rated draw | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#automationLoadKw` (284-286) -> `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` (159-166) sums `AUTOMATION_POWER_KW` for `conditionPct > 0`; feeder = 3 kW (automation-profiles.ts:72, 181-190) |
| Backup check | Pass | source-verified | `#automationLoadWithinBackup` (296-298) returns `#powerAvailable` (power-system.ts:236-245) |
| Generator usability | Pass | source-verified | `#generatorUsable` (136-156): auto transfer, capacity, fuel, infrastructure factor and a serviced transfer-switch asset |
| Grid outage, insufficient backup | Pass | source-verified | `powerAvailable` false -> Night `power_unavailable` + notice (`automation.ts:713-728`) |
| Agent sees load | Pass | source-verified | `get_automation_status` publishes `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup` (operations.ts:814-816) |
| Agent sees next enabling tool | Pass | source-verified | `POWER_UNAVAILABLE` notice names refuel_generator / buy_automation (automation.ts:720-726, 774-780); `get_power_status` publishes the low-reserve alert (operations.ts:918) |
| `report_grid_outage` exposed arguments | **Fail** | source-verified | handler reads `days`, `cause`, `extend` (operations.ts:840-845); provider schema is built by `mutationToolArgKeys` (registry.ts:347-368) and drops `days`; the closed validation schema (`validationSchemaFor`, registry.ts:242-261) rejects `cause` and `extend` because neither is in `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.json`) |
| Settlement once | Pass | source-verified | `#advancePowerNight` burns fuel once per outage Night and stamps the remaining count (power-system.ts:363-436) |

## Trace

Purchase of a generator installs capacity/fuel (`installGenerator`, power-system.ts:477-521). During an outage, `powerAvailable` compares generator kW (times infrastructure factor) with aggregate serviced automation load; the Night rule and the asset pass both consult it; `advancePowerNight` runs after rule evaluation so the whole reported outage is seen as down (automation.ts:804-806; power-system.ts:358-363).

## Defect

**AF-M4 (Medium).** `report_grid_outage`'s description advertises `extend=true`, and the handler reads `cause`/`extend`, but the dispatcher's closed validation schema contains neither key, so the advertised capability is unreachable; `days` is also absent from the provider-visible schema (only the unrelated `daysRemaining` survives the filter). Fix: add `cause` and `extend` to the tool's declared keys/`COMMON_TOOL_ARG_KEYS` (or a hand-written `inputSchema`) and mention `days` in the description, or delete the dead handler reads and the advertised sentence. Positive regression: `{days: 2}` then `{extend: true, days: 5}` keeps the cause and the larger remaining count. Negative: `{days: 0}` still returns `VALIDATION_ERROR` with no state change.
