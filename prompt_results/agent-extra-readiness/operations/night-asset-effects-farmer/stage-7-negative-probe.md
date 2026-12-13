# Stage 7 - Negative probe

Source-traced negative cases (no runtime probe in this batch).

## Cut power

- Grid down (`report_grid_outage` -> `gridUp: false`, `power-system.ts:307-325`) and no usable generator: `powerAvailable` false (`:236-245`), every powered asset is skipped with `power_unavailable` and a `POWER_UNAVAILABLE` notice (`automation.ts:713-731`, `:767-785`); the irrigation controller branch skips too (`:525`, `:586-611`).
- Wear: skipped assets are never passed to `executeAutomationAsset`, so `useAutomationAsset` is not called and condition does not drop.
- Generator present but under capacity: `generatorKw * factor < installedAutomationLoadKw` -> same skip.
- Generator present and sufficient: assets run and wear once; the generator transfer asset consumes fuel only when it carries an outage (`advancePowerNight`, `power-system.ts:361-405`, applied after effects at `automation.ts:803`).

## Let service lapse

- At `conditionPct <= 0`, `assetForRule`/`assetsForRuleKind` stop returning the asset (`automation-assets.ts:349-405`), so the rule reports `no_execution_seam` or the asset loop reports `no_enabled_rule`; the effect stops.
- Wear cannot go below zero because `useAutomationAsset` refuses at `conditionPct <= 0` (`:259`).

## Double charge?

- `useAutomationAsset` is called once per asset per night (wornAssets), and annual maintenance is stamped per year (`lastMaintenanceYearIndex`, `:469-528`). No double wear path was found.

## What is missing

- The paused-under-outage readout (`pausedAutomationAssetsForState`) and the execution log are the only evidence; both are exposed (see [stage 8](stage-8-evidence-settlement.md)). No probe was run, so the exact order of outage advance vs effect execution is source-verified only.
