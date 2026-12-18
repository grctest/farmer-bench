# Stage 7 — Power and load

**Verdict: Partially functional.** The 6 kW gate against grid or generator is real and the outage path is correct, but the power recovery surface is incomplete: `report_grid_outage` does not advertise `days` and cannot accept its advertised `extend`/`cause`, and power hints disagree (RM-13, RM-14, RM-17).

## Load and availability

| Symbol | Behaviour | Exact source |
|---|---|---|
| `AUTOMATION_POWER_KW` | Derived from `AUTOMATION_ASSET_PROFILES[].powerKw`; the milker is 6 kW | `automation-profiles.ts#AUTOMATION_POWER_KW` |
| `installedAutomationLoadKw` | Sums the profile kW of every asset with `conditionPct > 0` (not only bound or executing assets) | `power-system.ts#installedAutomationLoadKw` |
| `automationLoadKw` | Equals `installedAutomationLoadKw` | `automation-assets.ts#automationLoadKw` |
| `automationLoadWithinBackup` | Equals `powerAvailable` exactly — a redundant alias, no extra rule | `automation-assets.ts#automationLoadWithinBackup` |
| `generatorUsable` | Requires a power seam, `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, a non-failed infrastructure generator, and (if an automatic-transfer automation asset exists) at least one with `conditionPct > 0` | `power-system.ts#generatorUsable` |
| `powerAvailable` | True with no power seam or when `gridUp`; otherwise `generatorUsable && generatorKw × infrastructureFactor >= installedAutomationLoadKw` | `power-system.ts#powerAvailable` |
| `advancePowerNight` | Burns `generatorNightFuelLitres` when an outage is carried, posts fuel to `utilities`/`cash`, decrements `outageDaysRemaining`, restores `gridUp` at zero, emits `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator` | `power-system.ts#advancePowerNight` |
| `reportGridOutage` | Rejects non-integer/out-of-range days, `ALREADY_OUT` unless `extend`, normalises an unknown cause to `unclassified`, re-derives the availability bucket | `power-system.ts#reportGridOutage` |

In the Night loop, a bound milker with no power records `power_unavailable` and does not wear or execute (`automation.ts#runNightAutomations`). The outage is advanced *after* rule evaluation, so the whole reported outage is seen as down by consumers.

## The 6 kW against the default backup

The automatic-transfer generator profile installs 20 kW and 200 L (`automation-profiles.ts#generator_auto_transfer` → `power-system.ts#installGenerator`). One milker at 6 kW is within 20 kW. The generator burns `max(1, round(generatorKw × 0.05))` = 1 L per carried outage night (`generatorBurnForNight`), so 200 L is 200 nights. The backup load is the *whole* serviced automation fleet, so six milkers (36 kW) would fail the gate even though each alone fits; this is the published `POWER_LOAD_SHEDDING_MODE = 'skip_all'` policy, not a per-asset bug (`power-system.ts#POWER_LOAD_SHEDDING_MODE`).

## Observability of the next enabling tool

- `get_automation_status` reports `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, the service view and condition alerts.
- The operations observation reports `power.gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `generatorKw`, `autoTransfer`, `installedAutomationLoadKw`, `generatorReserveHours` and `pausedAutomation`/`pausedAutomationAssetIds` (`observe-views.ts#projectOperationsView`).
- `POWER_UNAVAILABLE` notices exist, but `appendAutomationNotice` is called without `enablingTool` in the rule and asset power branches (`automation.ts`), so the hint is prose only (“Refuel the generator or buy_automation”).
- `get_power_status` has a single top-level `enablingTool: 'settle_power_export'` regardless of whether the problem is an outage, empty fuel or low reserve; the `lowReserveAlert` and `OUTAGE_FUEL_EXHAUSTED` notice do name `refuel_generator`.
- `pausedAutomation` rows carry `assetId`, `kind` and `loadKw` but no `enablingTool`.

## RM-13: `report_grid_outage` argument surface

`operations.ts#report_grid_outage` reads `days`, `cause` and `extend`. The exported schema (static evaluation) is:
`action, daysRemaining, dry_run, head_count, hiveCount, nightMove, payForSandbags, verb` — **no `days`**. `days` is nonetheless in the broad validation vocabulary, so a guessed `days` is accepted. `cause` and `extend` are **not** in the validation vocabulary: an in-process `validateToolArgs` evaluation of `{action, days: 3, extend: true}` and `{action, days: 3, cause: 'storm'}` both returned `VALIDATION_ERROR: must NOT have additional properties`. The description advertises `extend=true`, so that advertised capability is unreachable.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| Milker load is 6 kW from the profile | source-verified | `automation-profiles.ts#AUTOMATION_POWER_KW` |
| Outage with insufficient backup → `power_unavailable` | source-verified | `power-system.ts#powerAvailable`; `automation.ts#runNightAutomations` |
| Generator installs 20 kW / 200 L and burns 1 L/night | source-verified | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES`; `power-system.ts#installGenerator`, `#generatorBurnForNight` |
| `automationLoadWithinBackup` adds no rule | source-verified | `automation-assets.ts#automationLoadWithinBackup` |
| Load and paused assets are observable | source-verified | `operations.ts#get_automation_status`; `observe-views.ts#projectOperationsView` |
| `extend`/`cause` are rejected at the boundary | source-verified (static evaluation) | `validateToolArgs` on `report_grid_outage`; `operations.ts#report_grid_outage`; `tools/registry.ts#VALIDATION_ARG_KEYS` |
| `get_power_status` top-level enabling tool is always export settlement | source-verified | `operations.ts#get_power_status` |

## Findings

- **RM-13 (Medium)** — `report_grid_outage` schema/validation gaps.
- **RM-14 (Low)** — enabling-tool hints disagree across automation and power surfaces.
- **RM-17 (Low)** — grid energy for the 6 kW load is unpriced; only generator fuel is charged.
