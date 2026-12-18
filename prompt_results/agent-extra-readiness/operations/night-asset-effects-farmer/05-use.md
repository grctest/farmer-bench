# Stage 5 — Use

**Question:** does `useAutomationAsset` record use and charge wear once per night?

**Evidence:** source-verified (contract in `lat.md/scheduler.md#Capital automation`).

## What works

- **Single wear writer.** `engine/automation-assets.ts#useAutomationAsset` (`:247-270`) finds the asset by id, returns `undefined` when absent or `conditionPct <= 0`, otherwise returns a new state with `conditionPct - 1`. It is the only mutator of automation condition on the Night path.
- **At most one call per asset per Night.** Only caller is `automation.ts#executeAutomationAsset` (`:257-260`); `runNightAutomations` executes each asset at most once through the `wornAssets` Set:
  - irrigation-controller branch (`:573-584`),
  - non-irrigation rule branch (`:784-802`),
  - bound-asset sweep (`:809-845`), each checking/adding `wornAssets` so the second loop cannot re-execute an asset already run by a rule.
- **Wear is conditional on real work.** `executeAutomationAsset` charges only when `didWork` is true — either `effect.state !== state` or a note outside `NO_OP_EFFECT_CODES` fired. An idle feeder (no feed), empty collector, warm-night heater, capped-ventilation herd, or dry pivot returns the same state and produces no wear.
- **Persisted.** Wear lands in `extendedSystems.automationAssets.assets[].conditionPct`, surfaced by `automationServiceObservation`, `get_automation_status`, and `observation.infrastructure.automation`.

## What is broken / missing for an agent

- **Wear rate is a constant**, not a profile field (`conditionPct - 1` at `:259`). No asset can declare a different rate, and a `notice_only` kind cannot declare zero wear.
- **`wornAssets` records attempts, not wear.** `wornAssets.add(asset.id)` happens after `executeAutomationAsset` even when `outcome.didWork` is false (`:796`, also `:838`, `:577`). A later rule cannot retry an asset that did no work that night, even though no wear was charged. In practice the impact is bounded: `set_automation` rejects a second enabled rule binding the same `assetId` (`:518-530`), and an idle asset would produce the same no-op on a retry.
- **No auditable usage counter.** `AutomationAssetState` has only `conditionPct` plus `lastMaintenanceYearIndex`; `lastAutomationNight.executions` records `applied`/`reason` but not an explicit wear charge, so "one wear per night" is inferable only by diffing condition between consecutive snapshots.

## Fix

- Add `nightsUsed`/`lastWornDay` to `AutomationAssetState`, increment inside `useAutomationAsset` with a `(yearIndex, day)` guard, and expose them on `get_automation_status` and `projectAutomationView`. Keep `wornAssets` as the once-per-Night guard but add to it only when `didWork` is true, using a separate `attemptedAssets` Set if a no-op retry must be suppressed.
- Move the wear magnitude into `AUTOMATION_ASSET_PROFILES[].wearPerNight` (finding F3).
