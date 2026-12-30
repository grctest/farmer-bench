# Stage 7 — Power and load

## What was checked

- `automationLoadKw` (`automation-assets.ts:297`) delegates to
  `installedAutomationLoadKw` (`power-system.ts:194`), which sums
  `AUTOMATION_POWER_KW[kind]` over assets with `conditionPct > 0`. A single
  camera contributes 0.5 kW.
- `automationLoadWithinBackup` (`automation-assets.ts:305`) returns
  `powerAvailable(state)` (`power-system.ts:268`), i.e.:
  - no `extendedSystems.power` seam → `true` (grid assumed up);
  - `gridUp` → `true`;
  - otherwise `generatorUsable(state)` and
    `generatorKw × generatorInfrastructureFactor(state) ≥ installedAutomationLoadKw(state)`.
- `generatorUsable` (`power-system.ts:165`) requires the power seam,
  `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, a healthy
  infrastructure generator factor, and a transfer switch asset with
  `conditionPct > 0` (or a healthy infrastructure `generator`).
- A grid outage with insufficient backup: `report_grid_outage` creates/updates
  the power seam with `gridUp: false`; with no generator, `powerAvailable`
  becomes `false`, so the rule records `power_unavailable`, a
  `POWER_UNAVAILABLE` notice is emitted with `enablingTool: 'refuel_generator'`,
  and `installedSecurityCameras` returns 0 (cameraShare 1).
- `pausedAutomationAssetsForState` (`automation-assets.ts:335`) lists each
  serviced, powered-load asset with `loadKw` and `reason: 'power_unavailable'`;
  `projectInfrastructureView` publishes it as
  `infrastructure.power.pausedAutomation`, `pausedAutomationAssetIds`, and
  `criticalLoads` with per-asset `powerKw`, `powered` and `ruleBound`
  (`observe-views.ts:4080-4200`).
- Agent-facing next steps:
  - load and backup capacity: `get_automation_status` returns `totalLoadKw`,
    `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`;
  - power state/refuel alert: `get_power_status` returns `available`,
    `generatorKw`, `generatorFuelL`, `autoTransfer`,
    `installedSwitchConditionPct`, `lowReserveAlert`, `lastNightExecutions`;
  - enabling tools seen by the agent: `buy_automation` (generator) in the
    advisory text, `service_automation` for a worn asset,
    `refuel_generator` on the `POWER_UNAVAILABLE` notice/alert.
  - `report_grid_outage` is the tool that *creates* an outage (used for
    tests/scenarios), not a recovery tool; the prompt's mention of it is the
    outage-injection surface.
- Note: `automationBackupCoversLoad` (`automation-assets.ts:314`) checks raw
  `generatorKw ≥ loadKw` independently of grid state and switch state.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | `report_grid_outage` (`operations.ts:996`, phase `*`), `get_power_status` (`operations.ts:1045`, phase `*`), `get_automation_status` (`operations.ts:940`) |
| Provider schema | `report_grid_outage: ['action','days','cause','extend']`; `get_power_status: ['action','generatedKwh']` |
| Availability | phase `*`, no predicate |
| Handler | `reportGridOutage`, `get_power_status` reads `powerAvailable`/`lowGeneratorReserveAlert` |
| Engine mutation | `reportGridOutage` writes `extendedSystems.power`; no mutation in reads |
| Scheduler / Night caller | `runNightAutomations` checks power before executing; `advancePowerNight` advances outage and burns fuel |
| Persisted state | `extendedSystems.power {gridUp, outageDaysRemaining, generatorKw, generatorFuelL, autoTransfer, ...}` |
| Invariants | power bounds in `assertLeverageState` (outage 0..MAX_OUTAGE_DAYS, fuel/kW ≥ 0) |
| Observation / alert | `infrastructure.power.*`, `pausedAutomation`, `POWER_UNAVAILABLE` notice, `lowGeneratorReserveAlert` |
| Ledger / NAV | outage fuel cost debits `utilities` / credits `cash`; opt-in power-continuity NAV bucket |
| Exact source symbol | `powerAvailable`, `generatorUsable`, `installedAutomationLoadKw`, `advancePowerNight`, `reportGridOutage` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| 0.5 kW load derived from profile | `automation-profiles.ts:187`, `power-system.ts:194` | source-verified |
| `powerAvailable` gates grid/generator | `power-system.ts:268-279` | source-verified |
| `generatorUsable` requires switch + fuel | `power-system.ts:165-192` | source-verified |
| Outage with no backup → `power_unavailable` | `automation.ts:798-826`, `power-system.ts:281` | source-verified |
| Paused-asset disclosure and load in observation | `automation-assets.ts:335-350`, `observe-views.ts:4080-4200` | source-verified |
| Status exposes load, backup, refuel alert | `operations.ts:975-981`, `:1045-1100` | source-verified |
| Night fuel burn and outage advance | `power-system.ts:427-530` | source-verified |

## Outcome

**Fully functional** in source.

