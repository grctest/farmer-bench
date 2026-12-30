# 08 — Interaction with the enterprise it serves

## Scope verdict

**Fully functional (source-verified)** for the intended indirect seam: the
switch keeps other powered automation alive during an outage and the failure
path is announced. A generator-only farm has no direct enterprise effect.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Control Night (no asset/power/input) is a no-op | Pass | source-verified | `runNightAutomations` passes are no-ops without seams |
| Switch keeps powered assets alive | Pass | source-verified | `powerAvailable` → `automation.ts` rule gate |
| Paused assets are named | Pass | source-verified | `pausedAutomationAssetsForState` line 335 |
| Failed/unpowered switch is not silent | Pass | source-verified | `power_unavailable` execution + `POWER_UNAVAILABLE` notice + `get_power_status` |
| Downstream enterprise read (feeder/milker) | Pass (other assets) | source-verified | `applyAutomationEffect` autoFeed/autoMilking; `AUTO_FEED_KG_PER_HEAD = 2` |

## Trace

- **Public tool/action:** no tool mutates the generator-free-to-powered-asset
  seam directly; the agent uses `get_power_status`, `get_automation_status`,
  `report_grid_outage` and `buy_automation` (schemas in
  [07-power-load.md](07-power-load.md)).

### Control Night

A state with no `automationAssets`, no `automation.rules`, no `power` seam and
no other optional seams is passed to `runNightAutomations(state, nightClock,
'farmbench')`:

- `advanceInfrastructureNight` / `advanceDrainageNight` /
  `advanceWasteInspectionNight` return the state unchanged when their seams are
  absent;
- `chargeAutomationAnnualMaintenance` returns the state when the asset list is
  empty;
- `chargeAutomationLabourNight` returns the state when `assetCount === 0`;
- loop over rules is empty; loop over assets is empty;
- `advanceProtectedNight` is guarded by `protectedStructures.length > 0`;
- `advancePowerNight` returns `applyPowerAvailabilityBucket(state)`, which
  returns the same state when the power seam is absent;
- `executions` is empty, so `lastAutomationNight` is not added.

Therefore no gameplay state changes.

### Downstream seam (this asset serves other assets)

1. Install `auto_feeder` (3 kW) and `generator_auto_transfer` (0 kW) and bind
   the feeder rule to its asset.
2. `installedAutomationLoadKw` = 3 kW; during a grid outage `powerAvailable`
   is true while `generatorUsable` is true and 20 kW ≥ 3 kW.
3. The feeder rule executes, drawing `head * AUTO_FEED_KG_PER_HEAD` (2 kg/head)
   from feed inventory and crediting the herd's feed reserve (`autoFeed` in
   `automation-effects.ts`, `AUTO_FEED_KG_PER_HEAD = 2` at line 63).
4. For a milker, the Night effect stamps the persisted `missedMilkings: 0`,
   `lastMilkDay` and `lastMilkYear` on each milkable dairy herd.
5. If the switch is worn to 0, unfuelled, or absent and the grid is down:
   - `powerAvailable` is false;
   - the rule records `power_unavailable` and emits the `POWER_UNAVAILABLE`
     notice;
   - `pausedAutomationAssetsForState` lists the feeder with
     `reason: 'power_unavailable'`;
   - `get_power_status.available` is false and `buildObservation` shows
     `pausedAutomation` / `criticalLoads`.
   The enterprise is not silently unserved; the user can see the pause and the
   recovery tools (F-02 notes the enabling-tool accuracy gap).

A generator-only farm has `loadKw = 0`; `pausedAutomationAssetsForState`
returns `[]` and `automationBackupCoversLoad` returns true. Its only effect is
optional insurance.

## Notes

- The prompt's "inventory −2 kg/head against a herd feed reserve +2 kg/head" and
  "`missedMilkings:0` and `lastMilkDay`" are commands served by the feeder and
  milker assets; the generator is their power seam, not their producer.
- The generator's own `security` rule is not what keeps them alive; the
  `powerAvailable` seam from the installed generator is.
