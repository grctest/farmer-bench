# Stage 3 — Power gate

## Question

Does `powerAvailable` gate the night effect for powered assets only, so cutting power stops the effect and the wear charge?

## Intended contract (docs)

`lat.md/land-water.md#Farm utilities` (line 55): `powerAvailable` treats grid supply or an automatic-transfer generator with fuel as available; `report_grid_outage` and `advancePowerNight` model a bounded outage that burns fuel nightly and **stops automation until supply returns**. `lat.md/scheduler.md#Capital automation` (line 61): a rule executes only when a serviced asset exists and power reaches it, otherwise recording `no_execution_seam` or `power_unavailable`.

## What works

- The gate is live on all three effect paths in `src/farmbench/engine/automation.ts#runNightAutomations`: irrigation work-order proposal at `:124-149`, serviced-rule execution at `:212-220`, and continuous-asset execution at `:258-266`. All call `powerAvailable(next)` before any `useAutomationAsset` / `applyAssetEffect`.
- `--seed 1` P2 probe: with a purchased feeder, night 1 delivered feed and wore `100→99`. After `report_grid_outage {days:2}` (`powerAvailable:false`), nights 2 and 3 produced **zero** `AUTOMATION_FEED_DELIVERED` notices and condition stayed `99`; the restored night 4 produced a delivery and wore `99→98`. The suspected "unpowered assets still apply their effect" seam is **not present**.
- `--seed 1` P4 probe E: with a standing rule and a 3-night outage, both execution paths returned `power_unavailable`, no feed effect fired, and condition stayed `100`.
- Generator backup is real: P4 probe F bought a `generator_auto_transfer` (20 kW, 200 L), reported a 3-night outage, and observed `powerAvailable:true`, continued feed delivery, fuel `200→199 L`, and exactly one wear point on both generator and feeder. `installGenerator` (`power-system.ts:174-194`) wires the asset into the power seam through `buyAutomationAsset:265-272`.

## What is broken or missing for an AI agent

- **Non-irrigation power failures are notice-only and duplicated.** Irrigation emits a dedicated `IRRIGATION_POWER_UNAVAILABLE` notice naming `buy_automation` (`automation.ts:131-148`); the rule and continuous branches (`:212-220`, `:258-266`) push only a generic `AUTOMATION_EXECUTED` reason. P4 E produced **two** identical `power_unavailable` notices for one asset in one night (`Night rule AUTO-FEED-R …` and `Night rule asset:AUTO-ASSET-1 …`), with no `refuel_generator` hint.
- **`powerAvailable` is a farm-wide boolean, not per-asset load.** With `powerKw` unconsumed (stage 2), one generator runs unlimited high-draw assets; the gate cannot express "enough power for some assets but not all".
- **Power truth is not consistent across one Night** — see stage 8 / finding F5: `advancePowerNight` restores the grid at the end of the last outage night inside the scheduler system, before Night finance settlement reads `powerAvailable` for theft deterrence.

## Fix

1. Emit one structured `POWER_UNAVAILABLE` notice per asset per night (dedupe by asset id) with `enablingTool:'refuel_generator'`, mirroring `automation.ts:131-148`.
2. Make the power gate load-aware using `powerKw` (stage 2 fix) so a generator can be undersized.
3. Move grid restoration to an end-of-Night system after finance (finding F5).

## Evidence citations

`--seed 1` P2 rows `night2_power_down`/`night3_power_down`/`night4_power_restored`; P4 E `execNotices` (two `power_unavailable`); P4 F `afterOutage.available:true`, `generatorFuelL:200→199`; `src/farmbench/engine/automation.ts:124-149,212-220,258-266`; `src/farmbench/engine/power-system.ts#powerAvailable:52-57`, `#advancePowerNight:108-133`, `#installGenerator:174-194`; `lat.md/land-water.md#Farm utilities`, `lat.md/scheduler.md#Capital automation`.
