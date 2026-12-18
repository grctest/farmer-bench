# Stage 7: Power and load

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `get_power_status` and `report_grid_outage` are registered, but `report_grid_outage`'s exported schema does not admit its own required `days` (and omits `cause`/`extend`) (AS-F02). |
| Reachable | PARTIAL | Outages are reachable through the events system and through `report_grid_outage` only if the caller emits an unadvertised `days`; a schema-conforming caller cannot force one. |
| Executed | PASS | `powerAvailable` gates the Night rule and the asset loop; `advancePowerNight` burns fuel once per Night. |
| Effective | PASS | A grid outage with a usable automatic-transfer generator of sufficient kW keeps the scraper running; otherwise it is skipped. |
| Observable and recoverable | PARTIAL | `get_power_status` publishes state, load, reserve alert and next tool `settle_power_export`; `loadWithinBackup` is really the availability flag (AS-F11). |
| Settled and durable | PASS | Power state persists on `extendedSystems.power` and is validated by `assertLeverageState`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public tools | `report_grid_outage` (`operations.ts` 930-972), `get_power_status` (973-1045), `buy_automation` for the generator asset (703-765). |
| Exported schemas | Artifact `operations-7.json` for `report_grid_outage`: `daysRemaining`, `head_count`, `hiveCount`, `nightMove`, `payForSandbags`, `action`, `verb` - **no `days`, `cause` or `extend`**. `operations-8.json` for `get_power_status` includes `generatedKwh`. |
| Dispatch validation | `registry.ts#validationSchemaFor('operations', true)` is closed over `VALIDATION_ARG_KEYS` derived from the fallback union. `days` is present in that union; `cause` and `extend` are not, so they are rejected at the boundary even if a caller sends them. |
| Handler reads | `report_grid_outage`: `input['days']`, `cause`, `extend` (941-945). `get_power_status`: `generatedKwh` (987). |
| Engine mutation | `src/farmbench/engine/power-system.ts#reportGridOutage` (246-325): days must be an integer 1..`MAX_OUTAGE_DAYS` (30); refuses a second report while down unless `extend`; persists `gridUp:false`, `outageDaysRemaining`, `cause`. |
| Load authority | `power-system.ts#installedAutomationLoadKw` (160-167) sums `AUTOMATION_POWER_KW` over assets with condition > 0; `#powerAvailable` (233-242) is grid-up or (generator usable AND generator kW >= load); `#generatorUsable` (137-157) requires auto-transfer, kW > 0, fuel > 0, a healthy infrastructure generator, and a serviced `generator_auto_transfer` asset when one exists. |
| Night caller | `automation.ts#runNightAutomations` power gates (574, 635, 704, 768-783, 820-835) and `advancePowerNight` at 859 (called once per Night from the scheduler). |
| Persisted state / invariants | `extendedSystems.power` (`PowerState` 29-54), validated by `invariants-extra.ts#assertLeverageState` 367-407; `#assertPowerAvailabilityParity` when the opt-in bucket is enabled. |
| Observation / NAV | `get_power_status` data (1006-1041); low-reserve alert `power-system.ts#lowGeneratorReserveAlert` (805-828) is consumed by both the tool (1017) and the observation tail (`observe-views.ts` 5035, 5084-5086). Power continuity is an optional signed NAV bucket (`scoring.ts` 680-687). |
| Evidence class | source-verified; committed-artifact for the schemas. |

## Entity-specific checks

- The 2 kW scraper load comes from `AUTOMATION_POWER_KW.auto_scraper` (`automation-profiles.ts` 189-198) and counts toward `installedAutomationLoadKw` while the asset is serviced.
- During a grid outage with no generator, `powerAvailable` is false: the rule logs `power_unavailable` and appends a `POWER_UNAVAILABLE` notice; the asset loop repeats it for each unbound-or-bound asset. The notice's resolving tool is `get_power_status` via `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts` 4465).
- `automationLoadWithinBackup(state)` is literally `powerAvailable(state)` (`automation-assets.ts` 284-286), so on a live grid it is true even when `backupCapacityKw` is 0. The `get_automation_status` field `loadWithinBackup` therefore means "power is available now", not "backup can carry the load" (AS-F11).
- `generatorUsable` is the switch/condition authority: a worn-out purchased generator asset disables backup even though its kW/fuel remain persisted; servicing it restores backup. Selling it clears kW, fuel and transfer (`sellAutomationAsset` 585-605).
- Fuel burn uses generator capacity, not load (`generatorBurnForNight` 332-338, `generatorNightFuelLitres` 347-354).
- `get_power_status` always reports `enablingTool: 'settle_power_export'`, even when the next need is refuelling or restoring the outage - a weak recovery hint (noted, AS-F15 family).
- The `get_power_status` provider schema carries the whole operations migration key set (artifact `operations-8.json`), which is noise rather than a functional defect.

## Findings

- [AS-F02](findings-and-fixes.md#as-f02-high-report_grid_outage-does-not-export-days-and-cannot-carry-causeextend) - the outage tool is advertised but not callable as described.
- [AS-F11](findings-and-fixes.md#as-f11-low-loadwithinbackup-is-really-poweravailable) - the field label overstates what is checked.
- [AS-F15](findings-and-fixes.md#as-f15-low-refusals-omit-actionable-enabling-tools) - power-related recoveries do not consistently name the next tool.

Back to the [pack index](README.md).
