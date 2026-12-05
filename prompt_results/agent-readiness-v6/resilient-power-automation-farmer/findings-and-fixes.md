# Findings and fixes - resilient-power and automation farmer

All findings are source-verified from current code unless labelled otherwise. Prior
finding IDs are historical leads only. No source, test, catalog, config, `lat.md/` or
prompt file was modified.

## Critical

None.

## High

### PA39-H1 - Selling the generator asset leaves its power capacity, fuel and transfer switch active

- **Where:** `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`
  (`:501-547`); `src/farmbench/engine/power-system.ts#installGenerator`
  (`:456-500`); `src/farmbench/engine/power-system.ts#generatorUsable` (`:132-152`).
- **Problem:** `installGenerator` writes `generatorKw`, `generatorFuelL` and
  `autoTransfer` into the power seam. `sellAutomationAsset` only removes the asset
  record and posts the residual proceeds; it never clears the power seam. After a
  sale `generatorUsable` sees no `generator_auto_transfer` asset and returns true
  (`power-system.ts:145-147`), so backup power and the remaining fuel keep working.
  At 100% condition the sale returns the full 2,800,000c capital, making
  buy-then-sell cash-neutral while the farm keeps a free generator.
- **Fix:** in `sellAutomationAsset`, when the sold asset is
  `generator_auto_transfer`, recompute the power seam from the remaining generator
  assets (kW, fuel, autoTransfer) or zero it; add an `uninstallGenerator` helper
  symmetric to `installGenerator`.
- **Positive regression:** buying then selling a generator leaves
  `powerAvailable` false during an outage and `get_power_status.generatorKw` at 0.
- **Negative regression:** selling a non-generator asset leaves power untouched.

## Medium

### PA39-M1 - Two generator registration paths install different fuel reserves

- **Where:** `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`/
  `#GENERATOR_REGISTRATION_FUEL_L` (`:98-99`);
  `src/farmbench/tools/registry/infrastructure.ts` register path (`:173-180`);
  `src/farmbench/engine/automation-profiles.ts` generator profile (`:148-160`);
  `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (`:227-233`).
- **Problem:** `register_infrastructure_asset kind=generator` installs 20 kW and
  100 L at the infrastructure registration price. `buy_automation
  assetKind=generator_auto_transfer` installs 20 kW and 200 L at 2,800,000c plus an
  automation asset. The published `GENERATOR_REGISTRATION_*` constants no longer
  describe the automation path, and the same capability has two prices.
- **Fix:** source both paths from `AUTOMATION_ASSET_PROFILES.generator_auto_transfer`
  (or make the infrastructure constants the single authority and reference them
  from the profile).
- **Positive regression:** both purchase paths report the same kW and fuel for the
  same generator.
- **Negative regression:** a non-generator infrastructure registration is
  unaffected.

### PA39-M2 - The default automation rule id silently replaces a rule on another field

- **Where:** `src/farmbench/tools/registry/operations.ts#set_automation`
  (`:392`, `:394-399`, `:498-499`).
- **Problem:** the id defaults to `AUTO-${kind}`. Setting a second
  `irrigation_timer` for another field without an explicit `ruleId` finds the
  existing rule by id and overwrites it, so the first field silently loses its
  timer.
- **Fix:** default the id to include the scope (`AUTO-${kind}-${fieldId || herdId}`)
  or refuse an upsert that changes the field/herd without an explicit rule id.
- **Positive regression:** two irrigation timers on two fields coexist.
- **Negative regression:** an explicit `ruleId` still updates the intended rule.

## Low

### PA39-L1 - `refuel_generator` does not refresh the power availability bucket

- **Where:** `src/farmbench/tools/registry/infrastructure.ts#refuel_generator`
  (`:724-739`); `src/farmbench/engine/power-system.ts#applyPowerAvailabilityBucket`
  (`:198-211`).
- **Problem:** every other power mutation (`reportGridOutage`, `installGenerator`,
  `advancePowerNight`, export settlement) reapplies the bucket, but refuelling only
  mutates `generatorFuelL`. The NAV `powerContinuityCents` can stay stale until the
  next Night.
- **Fix:** wrap the returned state in `applyPowerAvailabilityBucket`.
- **Positive regression:** refuelling during an outage raises the availability
  factor immediately.
- **Negative regression:** a grid-up farm stays neutral.

### PA39-L2 - Housing rejection names an unregistered enabling tool

- **Where:** `src/farmbench/engine/housing.ts` (`:464-471`).
- **Problem:** it returns `enablingTool: 'repair_infrastructure'`, while the
  registered tool is `repair_infrastructure_asset` and every other caller uses that
  name (for example `observe-alerts.ts:3278`).
- **Fix:** rename the hint to `repair_infrastructure_asset`.
- **Positive regression:** the hint resolves through `findTool`.
- **Negative regression:** the rejection code stays `PASTURE_ASSET_FAILED`.

### PA39-L3 - Prompt-referenced design docs are absent from `lat.md/`

- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Problem:** archived copies exist under `latest_plans/archive/`; current paths do
  not resolve.
- **Fix:** restore current versions or update the prompt references. (Not changed
  during the audit.)
- **Positive regression:** `lat check` resolves every referenced path.
- **Negative regression:** n/a.

## Prior-finding status

| Prior ID | Claim | Current status |
| --- | --- | --- |
| M-39-1 | `generatorUsable` is false whenever `automationAssets` exists without a live `generator_auto_transfer` asset | **Not reproduced.** Current code returns true when no `generator_auto_transfer` asset exists (`power-system.ts:145-147`); it returns false only when such an asset exists with `conditionPct <= 0`. The prior claim no longer matches source. |
| get_power_status installed-switch condition and purchase-install note | previously fixed | Confirmed present: `installedSwitchConditionPct` is reported (`operations.ts:1086-1100`) |
