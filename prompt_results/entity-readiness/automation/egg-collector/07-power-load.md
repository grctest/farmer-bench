# 07 — Power and load

## Verdict

**Fully functional** — the 2 kW load is derived from the profile and gates Night execution against the grid or a usable generator; an outage with insufficient backup yields `power_unavailable`, with a `POWER_UNAVAILABLE` notice and `get_power_status` / `get_automation_status` disclosure.

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Load authority | `power-system.ts#installedAutomationLoadKw` (via `automation-assets.ts#automationLoadKw`) | sums `AUTOMATION_POWER_KW[kind]` for assets with `conditionPct > 0`; 2 kW for `egg_collector` | source-verified |
| Grid gate | `power-system.ts#powerAvailable` | `true` when no power seam or `gridUp`; otherwise `generatorUsable && generatorKw * factor >= installedAutomationLoadKw` | source-verified |
| Generator usable | `power-system.ts#generatorUsable` | requires `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, healthy infra generator factor, and a live transfer switch when any switch exists | source-verified |
| Night gate | `automation.ts#runNightAutomations` | `if (!powerAvailable(next) || !automationLoadWithinBackup(next))` → `applied:false, reason:'power_unavailable'`; no effect, no wear | source-verified |
| Notice + next tool | `POWER_UNAVAILABLE` notice with `enablingTool: 'refuel_generator'`; message names `refuel_generator` / `buy_automation` | observable; the prompt's `report_grid_outage` is the outage-entry tool, not the recovery tool | source-verified |
| Outage entry | `power-system.ts#reportGridOutage` + `operations.ts` `report_grid_outage` (required `days` 1..30) | sets `gridUp:false`, `outageDaysRemaining` | source-verified |
| Outage night | `power-system.ts#advancePowerNight` | decrements the outage, burns fuel when carrying, posts `utilities`/`cash` fuel cost, emits `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator` | source-verified |
| Backup sizing | `automation-assets.ts#automationBackupCoversLoad` | `generatorKw >= loadKw` regardless of grid state | source-verified |
| Paused list | `automation-assets.ts#pausedAutomationAssetsForState` | returns each serviced, non-zero-load asset with `reason:'power_unavailable'` when backup does not cover the load | source-verified |
| Status disclosure | `get_power_status` (`available`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveAlert`) and `get_automation_status` (`totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`) | load and next tool visible | source-verified |
| Redundant predicate | `automationLoadWithinBackup` is defined as `powerAvailable` | the paired `||` check is duplicated (EC-F7) | source-verified |

## Trace

- **Public tools:** `buy_automation` (`generator_auto_transfer`, 20 kW / 200 L), `report_grid_outage`, `get_power_status`, `get_automation_status`.
- **Engine mutation:** `installGenerator` (purchase), `reportGridOutage`, `advancePowerNight`, `powerAvailable` gate in `runNightAutomations`.
- **Persisted state:** `extendedSystems.power.{gridUp, generatorKw, generatorFuelL, autoTransfer, outageDaysRemaining, availabilityFactor?}`.
- **Invariants:** `assertLeverageState` bounds `outageDaysRemaining` to 0..`MAX_OUTAGE_DAYS` and non-negative kW/fuel.
- **Observation/alert:** `get_power_status.lowReserveAlert`, `buildObservation.infrastructure.power`, `automation.assets[].powered`, `POWER_UNAVAILABLE` / `OUTAGE_FUEL_EXHAUSTED` notices.
- **Exact symbols:** `automationLoadKw`, `automationLoadWithinBackup`, `automationBackupCoversLoad`, `installedAutomationLoadKw`, `generatorUsable`, `powerAvailable`, `advancePowerNight`, `reportGridOutage`, `installGenerator`.
- **Evidence class:** source-verified.

## Post-remediation note (2026-12-30)

EC-F7 is implemented: the Night gate tests `powerAvailable` once (the duplicate
`automationLoadWithinBackup` conjunct is removed) and
`automationBackupCoversLoad` remains the distinct capacity read. The
`POWER_UNAVAILABLE` recovery hint is seam-derived (`buy_automation` when no
generator, `refuel_generator` when dry). Verified by
`tests/unit/engine/egg-collector-readiness.test.ts`
("EC-F7 single power predicate and distinct backup capacity").

