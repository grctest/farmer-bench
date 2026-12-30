# 05 — Effect on persisted state

## Scope verdict

**Fully functional (source-verified).** The generator effect is honestly
notice-only; the real persisted effect is installed at purchase and the
indirect power seam is live.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `applyAutomationEffect` has generator branch | Pass | source-verified | `src/farmbench/engine/automation-effects.ts` line 1032 |
| Effect returns unchanged state + notice | Pass | source-verified | note `AUTOMATION_GENERATOR_READY` |
| Effect class published as `notice_only` | Pass | source-verified | `AUTOMATION_ASSET_EFFECTS.generator_auto_transfer` (`automation-assets.ts` line 786) |
| `installGenerator(20, 200)` at purchase | Pass | source-verified | `buyAutomationAsset` → `installGenerator` |
| Indirect seam is live | Pass | source-verified | `power-system.ts#powerAvailable`, `installGenerator`, `advancePowerNight` |
| No state mutation in the Night effect | Pass | source-verified | `effect.state === state` |
| Condition mutation is separate | Pass | source-verified | `executeAutomationAsset` → `useAutomationAsset` (F-01 double-wear noted) |

## Trace

- **Public tool/action:** `buy_automation` performs the consequential install
  (via `buyAutomationAsset → installGenerator`); `get_power_status` and
  `get_automation_status` expose the resulting state. The `applyAutomationEffect`
  branch itself is engine-internal and has no standalone agent tool/schema.
- **Engine mutation at purchase:** `buyAutomationAsset` calls
  `installGenerator(purchased, 20, 200)` (`power-system.ts` line 571). This
  writes `extendedSystems.power`: `generatorKw += 20`, `generatorFuelL += 200`,
  `autoTransfer: true`, preserving grid/outage history, and runs
  `applyPowerAvailabilityBucket` (opt-in NAV factor).
- **Night effect:** `applyAutomationEffect(state, 'generator_auto_transfer',
  clock, linkedId, seed)` returns the identical state plus one
  `AUTOMATION_GENERATOR_READY` note. The note states capacity/fuel are installed
  at purchase and backup burns fuel only on a carried outage while the switch is
  serviced.
- **Indirect live seam:**
  - `powerAvailable` returns true for the grid, or for `generatorUsable` when
    generator capacity covers `installedAutomationLoadKw`;
  - other powered assets (auto feeder, milker, scraper, controller, camera)
    therefore keep running during a grid outage only while the switch is
    serviced and fuelled;
  - `installedSecurityCameras` also requires `powerAvailable`, so the switch
    preserves the camera's `theftDeterrenceFactor` contribution during an
    outage;
  - `advancePowerNight` burns 1 L per carried night at 20 kW and wears the
    switch.
- **Persisted state/invariants:** `extendedSystems.power` fields
  (`gridUp`, `generatorKw`, `generatorFuelL`, `autoTransfer`,
  `outageDaysRemaining`, `outageNights`, `outageFuelUsedL`,
  `outageFuelCostCents`, `lastOutage`) are validated in `assertLeverageState`.
- **Observation/alert:** `get_power_status` publishes the seam and
  `lastNightExecutions`; `buildObservation` exposes `infrastructure.power` and
  `infrastructure.automation`.
- **Ledger/NAV:** no ledger entry for the notice; fuel cost is posted by
  `advancePowerNight` only on a carried night; the asset's capital sits in the
  `automation` NAV bucket.

## Notes

- This is the "honestly notice-only" case allowed by the prompt. The effect is
  not pretending to be productive; the consequential seam is the power system,
  not the Night message.
- `get_automation_status` explicitly reports `assetEffects` and `exchange`
  (`notice_only`, resale yes, reassignment no) so the UI cannot offer an
  unsupported control.
