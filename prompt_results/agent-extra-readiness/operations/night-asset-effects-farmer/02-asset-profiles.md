# 02 — Asset profiles

**Question:** does `AUTOMATION_ASSET_PROFILES` define each asset's effect rule
and wear/maintenance cost?

**Result:** **Works**, with one design caveat: the profile governs the effect
rule, capital, maintenance, rated power, residual labour and the scale gate,
but the **wear rate is not a profile field** — it is a hard-coded one point in
two writers.

## Profile table

`AUTOMATION_ASSET_PROFILES` is defined in
`src/farmbench/engine/automation-profiles.ts:58` and re-exported from
`src/farmbench/engine/automation-assets.ts:31–37`. Nine live kinds:

| Kind | ruleKind | Capital ¢ | Annual maint ¢ | kW | Scale gate |
|---|---|---|---|---|---|
| `auto_feeder` | `auto_feeder` | 2,500,000 | 180,000 | 3 | 40 head |
| `robotic_milker` | `set_milking` | 18,000,000 | 900,000 | 6 | 40 dairy_cow head |
| `auto_scraper` | `overnight_work_continuation` | 4,000,000 | 240,000 | 2 | 60 head |
| `ventilation_controller` | `frost_heater` | 1,800,000 | 120,000 | 4 | 40 head |
| `irrigation_controller` | `irrigation_timer` | 1,200,000 | 90,000 | 2 | 40 pivot acres |
| `grain_dryer_controller` | `overnight_work_continuation` | 900,000 | 70,000 | 8 | 60 acres |
| `egg_collector` | `overnight_work_continuation` | 3,200,000 | 200,000 | 2 | 200 layer head |
| `generator_auto_transfer` | `security` | 2,800,000 | 160,000 | 0 | none |
| `security_camera` | `security` | 400,000 | 30,000 | 0.5 | none |

- Each row also carries `hoursSavedPerDay`,
  `labourHoursStillRequiredPerDay`, `scaleBasis`, optional `targetSpeciesIds`
  and `needsPivot`, and (generator) `generationKw`/`fuelReserveL`.
- Purchases are gated by `scaleForAsset` (`automation-assets.ts:121`) and
  posted to the ledger by `buyAutomationAsset` (`automation-assets.ts:152`).
  Same-kind duplicates and same-enterprise duplicates are refused before cash
  moves.
- Maintenance cost is published per profile and turned into a repair price by
  `automationRepairCostCents` (`automation-profiles.ts:170`) =
  `annualMaintenanceCents × (100 − conditionPct) / 100`. The annual fee is
  charged on the first Night at/after install by
  `chargeAutomationAnnualMaintenance` (`automation-assets.ts:471`), year-stamped
  through `lastMaintenanceYearIndex`.
- Rated kW derives from the same table via `AUTOMATION_POWER_KW`
  (`automation-profiles.ts:184`), so profile edits move load and backup sizing
  together.

## What is not in the profile

- **Wear rate.** Both wear writers hard-code one point:
  `useAutomationAsset` (`automation-assets.ts:280`, `conditionPct - 1`) and
  `wearGeneratorSwitch` (`power-system.ts:410`, `conditionPct - 1`). A profile
  edit cannot change wear, and no profile field documents "one point per
  working Night" except the prose in `lat.md/scheduler.md#Capital automation`.
- **Effect rate.** Effect magnitudes live in the effect module
  (`AUTO_FEED_KG_PER_HEAD`, `AUTO_EGG_DOZENS_PER_HEAD`,
  `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `AUTO_DRYER_TARGET_MOISTURE_PCT`), not in
  the profile row. That is a reasonable split (profile = capital/market shape,
  effect = biology), but "does the profile define the effect rule" is only true
  at the kind→rule routing level (`ruleKind`).

## Evidence

- `source-verified`: `automation-profiles.ts:1–196`,
  `automation-assets.ts:58–240`, `automation-assets.ts:471–600`,
  `lat.md/scheduler.md#Capital automation`,
  `lat.md/machinery-labor.md#Automation and energy entities`.
- `runtime-probed`: `probes/probe-02-buy-bind-night.seed1.ts` + `.out` —
  `auto_feeder`, `ventilation_controller`, `security_camera` purchased OK;
  `robotic_milker` refused `SCALE_NOT_MET` (`currentScale: 0`);
  `irrigation_controller` refused `SCALE_NOT_MET` on a non-pivot field.

