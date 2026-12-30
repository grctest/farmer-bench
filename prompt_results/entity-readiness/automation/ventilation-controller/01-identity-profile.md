# 01 — Identity and profile

## Public surface

- **Tool/action:** `get_automation_status` (phase `*`), plus the purchase/set/service/sell tools in later stages.
- **Identity:** `ventilation_controller` is a member of `AUTOMATION_ASSET_KINDS` (`src/farmbench/engine/automation-profiles.ts`), which also declares `AutomationAssetKind`.
- **Profile (`AUTOMATION_ASSET_PROFILES.ventilation_controller`):**
  - `label: 'Ventilation controller'`
  - `capitalCents: 1_800_000`
  - `annualMaintenanceCents: 120_000`
  - `powerKw: 4`
  - `hoursSavedPerDay: 0.75`
  - `labourHoursStillRequiredPerDay: 0.25`
  - `minScale: 40`
  - `scaleBasis: 'head'`
  - `ruleKind: 'frost_heater'`
  - No `targetSpeciesIds`, no `needsPivot` → any livestock head counts.

## Scale derivation

`scaleFor(state, basis, filter)` (`automation-assets.ts`) sums `Math.max(0, herd.head)` from `state.livestock` or `Math.max(0, field.acres)` from `state.fields`. `scaleForAsset(state, kind, linkedId)` passes species/pivot/onlyId filters derived from the profile. For `ventilation_controller` it returns total persisted head (or the linked herd's head when `linkedId` is set). Opening state `H-001` is a 60-head `layer` herd, so the 40-head gate is met with no caller-supplied scale.

## Caps and invariants

- `MAX_AUTOMATION_ASSETS = 20` (`automation-assets.ts`).
- `assertLeverageState` (`state/invariants-extra.ts`) rejects `assets.length > MAX_AUTOMATION_ASSETS`, unknown kinds, non-finite/out-of-range `conditionPct`, bad install dates and `lastMaintenanceYearIndex > clock.yearIndex`.

## Status tool disclosure

`get_automation_status` (`tools/registry/operations.ts`) returns:

- per-asset `conditionPct`, `wornOut` (`<= 0`), `serviceDue` (`<= AUTOMATION_SERVICE_DUE_CONDITION_PCT`), and `enablingTool` (`service_automation` when due);
- `totalLoadKw` (`automationLoadKw`), `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`;
- `profiles`, `service` (`automationServiceObservation`), `conditionAlerts`, `labour` and `security`.

All numbers are profile-derived; no caller argument can set cost, load or scale (`buy_automation` accepts only `assetKind`/`kind`/`linkedId`).

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Profile matches 1.8M/120k/4kW/0.75/0.25/40-head/`frost_heater` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | source-verified |
| Kind list includes `ventilation_controller` | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` | source-verified |
| Cap is 20 | `automation-assets.ts#MAX_AUTOMATION_ASSETS` | source-verified |
| Head scale derives from persisted livestock | `automation-assets.ts#scaleFor`, `#scaleForAsset` | source-verified |
| Status exposes condition/service/load | `operations.ts#get_automation_status` | source-verified |
| Opening 60-head herd clears 40 | `scenario.ts#LIVESTOCK` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
