# 7. Power and load

## Scope

`automationLoadKw`, `automationLoadWithinBackup`, `generatorUsable` and
`powerAvailable` gate 6 kW against the grid or generator; a grid outage with
insufficient backup returns `power_unavailable`; the agent can see the load and
the next enabling tool.

## Stage verdict

**Pass for the Night/scheduler gate; Partial for the collect gate
(source-verified).** The 6 kW load, grid/generator availability and
`power_unavailable` path are live. The milk `collect` gate does not check power
(F-02).

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| Load = 6 kW for a serviced milker | `power-system.ts#installedAutomationLoadKw`, `automation-assets.ts#automationLoadKw` | source-verified | Pass |
| `automationLoadWithinBackup` | `automation-assets.ts#automationLoadWithinBackup` → `powerAvailable` | source-verified | Pass |
| Grid up → power available | `power-system.ts#powerAvailable` | source-verified | Pass |
| Outage → generator usable | `power-system.ts#generatorUsable` | source-verified | Pass |
| Outage + insufficient backup → `power_unavailable` | `automation.ts#runNightAutomations` | source-verified | Pass |
| Paused-asset view | `automation-assets.ts#pausedAutomationAssetsForState` | source-verified | Pass |
| Status exposes load | `get_automation_status` / `get_power_status` | source-verified | Pass |
| Next enabling tool | `POWER_UNAVAILABLE` notice `refuel_generator`; status gap F-05 | source-verified | Partial |
| Collect gate checks power | `registry-livestock.ts#collectLivestock` | source-verified | **Fail (F-02)** |

## Full trace

- **Public tool/action**: `get_power_status` (order 1051, phase `*`),
  `report_grid_outage` (order 1002, phase `*`), `buy_automation` (generator
  purchase), `refuel_generator`; `get_automation_status` reads load.
- **Exact schema**: `get_power_status` admits `generatedKwh`;
  `report_grid_outage` admits `days` (1–30), `cause`, `extend`.
- **Registration / availability predicate**: both phase `*`; no hidden state.
- **Engine behaviour**:
  - `installedAutomationLoadKw` sums `AUTOMATION_POWER_KW` over assets with
    `conditionPct > 0`; one robotic milker contributes 6.
  - `powerAvailable`: returns true when no `extendedSystems.power` seam exists
    or `gridUp`; otherwise requires `generatorUsable(state)` and
    `generatorKw × generatorInfrastructureFactor(state) >= installed load`.
  - `generatorUsable`: requires `autoTransfer`, `generatorKw > 0`,
    `generatorFuelL > 0`, positive infrastructure factor, and either a healthy
    `generator_auto_transfer` asset (condition > 0) or a healthy registered
    generator.
  - `reportGridOutage` sets `gridUp: false` and `outageDaysRemaining` bounded by
    `MAX_OUTAGE_DAYS`; `advancePowerNight` decrements the countdown after rule
    evaluation and burns fuel when the generator carries the load.
  - `runNightAutomations` refuses a rule when
    `!powerAvailable(next) || !automationLoadWithinBackup(next)` with
    `reason: 'power_unavailable'`, and emits one `POWER_UNAVAILABLE` notice per
    Night (`enablingTool: 'refuel_generator'`, text names `buy_automation`).
- **Scheduler / Night caller**: rule loop and asset loop in
  `automation.ts#runNightAutomations`; `advancePowerNight` called last so the
  reported outage is down for the whole evaluation.
- **Persisted state / invariants**: `extendedSystems.power` (gridUp,
  generatorKw, generatorFuelL, autoTransfer, outageDaysRemaining) validated by
  `assertLeverageState`; `extendedSystems.power.availabilityFactor` only on the
  opt-in bucket path.
- **Observation / alert**: `pausedAutomationAssetsForState` lists serviced loads
  paused with `reason: 'power_unavailable'` and is included in the observation
  tail; `get_automation_status` returns `totalLoadKw`, `backupCapacityKw`,
  `loadWithinBackup`, `backupCoversLoad`; `get_power_status` returns grid,
  generator, fuel, switch condition, `available` and `lastNightExecutions`.
- **Ledger / NAV settlement**: generator fuel burn posts a `utilities`/`cash`
  entry per carried outage night. Automation capital is written down in
  `environmentalQualityBreakdown` (`powerContinuityCents`) only on the opt-in
  availability-bucket path.
- **Exact source symbols**:
  `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`,
  `#installedAutomationLoadKw`, `#advancePowerNight`, `#installGenerator`,
  `src/farmbench/engine/automation-assets.ts#automationLoadKw`,
  `#automationLoadWithinBackup`, `#pausedAutomationAssetsForState`,
  `src/farmbench/engine/automation.ts#runNightAutomations`.
- **Evidence class**: `source-verified`.

## Findings

- **F-02 (Medium)**: the milk collect gate
  (`registry-livestock.ts#collectLivestock`, `hasRobot`) uses
  `assetForRule(state, 'set_milking', herd.id)`, which only checks
  `conditionPct > 0`, and never checks `powerAvailable`. An unpowered robot
  therefore still satisfies the parlor prerequisite for `collect` while the
  Night pass reports `power_unavailable`.
- **F-05 (Low)**: `get_automation_status` exposes `loadWithinBackup: false` but
  no resolving tool; `get_power_status`'s top-level `enablingTool` is
  `settle_power_export`, unrelated to restoring automation power. The next-tool
  is only in the transient Night notice (`refuel_generator` / `buy_automation`).

## Regression scenarios

- Positive: grid down with no generator, bound and powered `robotic_milker`
  → Night records `power_unavailable` and a `POWER_UNAVAILABLE` notice with
  `enablingTool: 'refuel_generator'`; no herd stamp and no wear.
- Negative: grid down with a usable generator whose kW ≥ 6 → the milker runs;
  with generator kW < 6 or fuel 0 → `power_unavailable`. After F-02's fix,
  `manage_livestock action:collect` with an unpowered robot and no parlor must
  refuse with a power/prerequisite error rather than minting a milk lot.
