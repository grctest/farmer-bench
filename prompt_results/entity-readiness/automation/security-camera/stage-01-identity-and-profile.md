# Stage 1 — Identity and profile

## What was checked

- `security_camera` is in `AUTOMATION_ASSET_KINDS`
  (`src/farmbench/engine/automation-profiles.ts:6`).
- Its `AUTOMATION_ASSET_PROFILES` row (`automation-profiles.ts:58`) is:
  label "Yard security camera", `capitalCents: 400_000`,
  `annualMaintenanceCents: 30_000`, `powerKw: 0.5`,
  `hoursSavedPerDay: 0.1`, `labourHoursStillRequiredPerDay: 0`, `minScale: 0`,
  `scaleBasis: 'acres'`, `ruleKind: 'security'`. Matches the prompt exactly.
- `MAX_AUTOMATION_ASSETS = 20` (`src/farmbench/engine/automation-assets.ts:63`).
- `scaleFor` (`automation-assets.ts:83`) sums persisted `herd.head` for `head`
  or `field.acres` for `acres`; `scaleForAsset` (`:121`) narrows by
  `targetSpeciesIds`, `needsPivot`, `onlyId`. The camera has no species filter
  and no pivot requirement, so it counts total field acres, and `minScale = 0`
  means the gate always passes (still evaluated).
- `AUTOMATION_POWER_KW` is derived from the profile table
  (`automation-profiles.ts:187`), so the 0.5 kW draw has one authority.
- Every number is profile-derived: `buy_automation` reads only `assetKind` and
  `linkedId` (`operations.ts:767`); cost, maintenance, power, hours and scale
  all come from `AUTOMATION_ASSET_PROFILES`.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | `get_automation_status` (operations domain, phase `*`, `operations.ts:940`) |
| Provider schema | read-only `action` plus allow-listed read keys; no caller economics |
| Availability | phase `*`, no `available` predicate → always exposed |
| Handler | `operations.ts:940` reads `state.extendedSystems.automationAssets.assets`, `automationServiceObservation`, `automationAssetConditionAlerts`, `automationLoadKw`, `automationLoadWithinBackup` |
| Engine mutation | none (read-only, returns same state) |
| Scheduler / Night caller | observation only; `runNightAutomations` is the mutation owner |
| Persisted state | `extendedSystems.automationAssets.assets[]` with `id, kind, conditionPct, installedYearIndex, installedDay, lastMaintenanceYearIndex?` |
| Invariants | `assertLeverageState` (`state/invariants-extra.ts:393`) bounds count, condition 0..100, dates; `assertStateInvariants` runs it |
| Observation / alert | `projectAutomationView` (`observe-views.ts:3866`) publishes assets, profiles, load; `automationAssetConditionAlerts` fans into alerts |
| Ledger / NAV | observation only; NAV read is `automationCapitalCents` (`scoring.ts:376`) |
| Exact source symbol | `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `get_automation_status` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| 400,000¢ capital, 30,000¢/yr maintenance, 0.5 kW, 0.1 h/day, 0 h/day still required, 0 acres, `security` | `automation-profiles.ts:58-165` | source-verified |
| Cap is 20 | `automation-assets.ts:63` | source-verified |
| `scaleFor` reads persisted head/acres | `automation-assets.ts:83-119` | source-verified |
| Status exposes condition / service due / load | `operations.ts:940-997`, `automation-assets.ts:725-770` | source-verified |
| Power kW single source | `automation-profiles.ts:187` | source-verified |

## Outcome

**Fully functional** in source. No finding in this stage.

