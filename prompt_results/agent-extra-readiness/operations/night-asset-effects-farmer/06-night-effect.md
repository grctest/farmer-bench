# 06 — Night effect

**Question:** does `applyAutomationEffect` apply the effect exactly once per
Night?

**Result:** **Works.** `applyAutomationEffect` has a single live caller chain,
runs once per asset per completed Night, and mutates real state for every
`night_effect` asset kind.

## Live caller chain

```
applyAutomationEffect            src/farmbench/engine/automation-effects.ts:999
  ← executeAutomationAsset       src/farmbench/engine/automation.ts:228
    ← runNightAutomations        src/farmbench/engine/automation.ts:565
      ← createSchedulerSystem    src/farmbench/engine/scheduler/index.ts:2299 (call at 2326, phase === 'night')
        ← createStandardSystems  src/farmbench/engine/systems.ts:240
          ← endPhase / tick      src/farmbench/engine/facade.ts:300
```

`applyAutomationEffect` has no other caller in `src/`; tests call it directly.
`runNightAutomations` likewise has only the scheduler caller.

## Effect dispatch and state mutation

`applyAutomationEffect` (`automation-effects.ts:999`) switches over the nine
kinds:

| Kind | Effect | Real state mutation |
|---|---|---|
| `auto_feeder` | `autoFeed` | moves feed lot quantity/value into `herd.feedReserveKg` / `feedReserveValueCents`; respects quarantine/assay |
| `egg_collector` | `autoEggCollection` | consumes `productUnits` into an `eggs` inventory lot with a day-scoped id; posts ledger; contamination stamp |
| `robotic_milker` | `autoMilking` | stamps `missedMilkings: 0` and `lastMilkDay/Year` (no milk lot) |
| `auto_scraper` | `autoScraping` | moves housing `manureKg` into manure-storage headroom + mass ledger |
| `ventilation_controller` | `autoVentilation` | `healthPct + 0.5` on confinement herds on frost Nights |
| `irrigation_controller` | `autoIrrigationTuning` | `pivotUniformityPct + 2` (cap 100) |
| `grain_dryer_controller` | `autoGrainDrying` | dries stored wet grain, charges metered fuel, records drying batches; once-keyed ledger |
| `security_camera` | inline `notice_only` | no state change; theft deterrence reads `installedSecurityCameras` (`farm-security.ts:508`) |
| `generator_auto_transfer` | inline `notice_only` | no state change; capacity/fuel installed by `installGenerator`, outage fuel/wear in `advancePowerNight` |

The `AUTOMATION_ASSET_EFFECTS` map (`automation-assets.ts:786`) classifies the
last two as `notice_only`; both still have real downstream effects outside the
Night effect (`installedSecurityCameras` and `generatorUsable`).

## One effect per Night

- The scheduler tick advances the clock first and calls `runNightAutomations`
  only when `completedClock.phase === 'night'`
  (`scheduler/index.ts:2324–2332`), i.e. once per day at the night→morning
  boundary.
- Per-asset idempotency:
  - egg lot id `AUTO-EGG-<scope>-<year>-<day>` (`automation-effects.ts:279`);
  - dryer batches keyed by `dryerBatchOnceKey` and guarded by
    `hasLedgerOnceKey` (`automation-effects.ts:900–925`);
  - milking stamp unchanged returns the same state;
  - ventilation/irrigation/scraping/feed return the same state on a no-op.
- The `wornAssets` set prevents a second rule or the asset loop from
  re-executing the same asset in the same Night.

## Observed (seed 1)

`probes/probe-02-buy-bind-night.seed1.out`:

- Night 1 applied `auto_feeder`, `ventilation_controller`, `security_camera`
  once each; execution reasons `asset_executed:*`; condition 100 → 99 each.
- Feed lot 2000 → 1880 kg = 120 kg for 60 layer head × `AUTO_FEED_KG_PER_HEAD`
  (2 kg/head), proving the real mutation.
- Ledger postings: `Automation annual maintenance` 330,000 ¢ (180k + 120k + 30k)
  and `Automation labour upkeep` 1,350 ¢ (0.75 residual h × 1,800 ¢/h).
- Notices: `AUTOMATION_FEED_DELIVERED`, `AUTOMATION_VENTILATION_DONE`,
  `AUTOMATION_SECURITY_MONITORED`, and three `AUTOMATION_EXECUTED`.

## Caveats

- The docs say rules apply "after the scheduler pass"
  (`lat.md/scheduler.md#Standing night automations`); the live tick runs
  `runNightAutomations` at the start of the Night scheduler pass, before
  carry-over cleanup and dispatch. Behaviour is ordered and deterministic, but
  the doc wording is off.
- For the irrigation controller, tuning runs before the field moisture
  threshold check; the controller can wear for tuning on a Night whose field is
  above threshold. That is consistent with "pivot tuning is a separate asset
  effect".

