# 07 — Power and load

## Scope verdict

**Fully functional (source-verified) on the forwarding/gating path; Medium
recovery-message defect F-02 and Low reserve-alert calibration F-03 are open.**

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `automationLoadKw` from profiles | Pass | source-verified | `automation-assets.ts` line 297 → `installedAutomationLoadKw` |
| Generator rated draw 0 kW | Pass | source-verified | profile `powerKw: 0`; `AUTOMATION_POWER_KW` derived |
| `automationLoadWithinBackup` = `powerAvailable` | Pass | source-verified | `automation-assets.ts` line 305 |
| `generatorUsable` requires seam, kW, fuel, transfer switch | Pass | source-verified | `power-system.ts` line 165 |
| `powerAvailable` outage math | Pass | source-verified | `power-system.ts` line 268 |
| `report_grid_outage` exposed, bounded 1..30 | Pass | source-verified | `operations.ts` line 996; `REQUIRED_TOOL_ARGS` |
| Outage → `power_unavailable` | Pass | source-verified | `automation.ts` line ~798 |
| Load and next tools visible to agent | Pass | source-verified | status + observation |
| Accurate recovery tool on `POWER_UNAVAILABLE` | **Fail** | source-verified | F-02 (always `refuel_generator`) |

## Trace

- **Public tools:** `report_grid_outage` (`operations.ts` line 996, phase `*`;
  `days` required 1..30, optional `cause`, `extend`), `get_power_status`
  (line 1045, phase `*`), `refuel_generator` (`infrastructure.ts` line 788,
  phase `M/A/E`, positive integer `litres`), and `service_automation`.
- **Engine load:** `installedAutomationLoadKw(state)` sums
  `AUTOMATION_POWER_KW[kind]` for assets with `conditionPct > 0`. The generator
  profile contributes 0, so a farm with only the switch has load 0.
- **Engine generator logic (`power-system.ts`):**
  - `generatorUsable`: power seam present, `autoTransfer`, `generatorKw > 0`,
    `generatorFuelL > 0`, infrastructure factor > 0, and either a generator
    switch with condition > 0 or a healthy infrastructure generator;
  - `powerAvailable`: no seam → true; `gridUp` → true; outage →
    `generatorUsable && generatorKw * factor >= installedAutomationLoadKw`;
  - `generatorBurnForNight(20) = max(1, 20 * 0.05) = 1 L/night`;
  - `generatorNightFuelLitres` returns max(1, ceil(min(burn, fuel))) = 1 L for
    this profile;
  - `advancePowerNight` decrements `outageDaysRemaining`, burns 1 L and posts
    `utilities` / `cash` of 135¢ (1 L × 120 base + 15 delivery) per carried
    night, records `outageNights` / fuel totals and `lastOutage` on restoration.
- **Night gate:** `runNightAutomations` evaluates
  `powerAvailable(next) && automationLoadWithinBackup(next)` before executing a
  rule-bound asset; failure records `power_unavailable` and a `POWER_UNAVAILABLE`
  notice (one per Night).
- **What the agent sees:** `get_automation_status` publishes
  `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`;
  `get_power_status` publishes the power seam, `available`, `generatorKw`,
  `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`,
  `lowReserveAlert` and `lastNightExecutions`; `buildObservation` publishes
  `infrastructure.power` including `pausedAutomation` and `criticalLoads`.
- **Persisted state/invariants:** `extendedSystems.power` as above;
  `assertLeverageState` checks bounds; `assertPowerAvailabilityParity` (on the
  opt-in availability bucket) checks producer/consumer agreement.
- **Ledger/NAV:** fuel cost on carried nights; no other posting. The opt-in
  `availabilityFactor` feeds `environmentalQuality.powerContinuityCents`.

## Findings

- **F-02 (Medium):** When the power gate blocks a rule (e.g. a feeder's and the
  switch is worn to 0), the `POWER_UNAVAILABLE` notice sets
  `enablingTool: 'refuel_generator'` and says "Refuel the generator or
  buy_automation", even when fuel is full and the actual blocker is
  `service_automation` (or no generator exists at all). The correct condition
  alert exists in `get_automation_status`, but the Night notice misdirects.
- **F-03 (Low):** `GENERATOR_LOW_RESERVE_NIGHTS = 2` with a 1 L burn and a
  200 L install/cap means the low-reserve alert requires fuel < 2 L, i.e. ~199
  carried outage nights, which a seeded 365-day run will not produce.

**Post-implementation (2026-12-30):** F-02 and F-03 are implemented and
verified; recovery tools are blocker-derived and the reserve threshold scales
to the installed capacity. See
`findings-and-fixes.md#Implementation status`.
