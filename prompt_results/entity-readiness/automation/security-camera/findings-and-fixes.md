# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/plan-prompt/automation-09-security-camera.md`.

Method: static source verification. Evidence class `source-verified` only —
runtime behaviour was not re-probed (no fixed-seed dispatcher probe was run).

## Ranked findings

| Id | Severity | Finding | Exact fix |
|---|---|---|---|
| SC-M1 | Medium | An unbound (or disabled-rule) camera still supplies `CAMERA_LOSS_SHARE = 0.25` to `theftDeterrenceFactor` because `installedSecurityCameras` (`automation-assets.ts:354`) tests only `kind`, `conditionPct > 0` and `powerAvailable`, while wear happens only from enabled-rule execution. The camera therefore gives full deterrence for free and never decays. | In `installedSecurityCameras`, require the camera id to be in `boundAssetIdsForRules(state)` (or scope the camera share to a camera that executed the previous Night). Add both regression arms below. |
| SC-M2 | Medium | The published "30,000¢/yr service" understates a continuously bound camera's true upkeep: one condition point is lost per executed Night (`useAutomationAsset`), so a bound camera hits 0% after 100 Nights and needs a 30,000¢ `serviceAutomationAsset` restore roughly 3.65 times per year (≈109,500¢/yr) on top of the 30,000¢/yr `chargeAutomationAnnualMaintenance` bill. | Either publish the per-Night wear rate and the resulting repair cadence in the profile/status view, or lower the wear rate so a full-condition cycle spans a year. Regression: a camera bound for 365 Nights must report its real annualised service cost, not the flat annual fee. |
| SC-M3 | Low | `get_automation_status` publishes `security.camerasPowered` as `installedSecurityCameras(state) > 0` (`operations.ts:983`). A worn camera at 0% reports `camerasPowered: false` even when power is fine, and the name conflates powered with serviced. | Rename/split to `servicedPoweredCameraCount` + `cameraShare`, or compute from `state.extendedSystems?.automationAssets?.assets` + `powerAvailable(state)` only. Regression: worn camera with grid up reports powered true, share 1. |
| SC-M4 | Low | `get_security_status` reads `siteId`/`site_id` (`farm-security.ts` tool handler) but the generated read-tool schema (`registry.ts#readToolArgKeys`) drops it because the description never names "site"; the per-site patrol narrowing in `securityStatusView` is unreachable through the dispatcher. | Add "site" to the description (or the per-tool handler arg key map) so `siteId` stays in the provider schema. Regression: a call with `siteId` validates and returns that site's patrol recency. |
| SC-M5 | Low | `sellAutomationAsset` credits `equipment` only by the condition-scaled proceeds (`automation-assets.ts:618`). Selling below 100% condition leaves the un-depreciated remainder stranded in the `equipment` ledger account and posts no `losses` entry, unlike `sell_structure`. | Post `losses` for `capitalCents - proceedsCents` (or credit the recorded cost and debit `losses`), mirroring the structure sale path. Regression: buy at 100%, wear to 50%, sell; ledger `equipment` returns to 0 and `losses` shows 200,000¢. |
| SC-M6 | Low | `buy_automation` accepts `linkedId` for `security_camera` and stores it on the asset record (`buyAutomationAsset`), although the camera is farm-wide (`linkedIdIgnored = true`). A nonexistent `linkedId` is not validated and the ignored argument is not echoed. | Ignore/echo `linkedId` for farm-wide kinds (`ignoredArgs: ['linkedId']`) or reject it with a specific code. Regression: `buy_automation {assetKind: 'security_camera', linkedId: 'bogus'}` either echoes the ignored arg or rejects. |
| SC-M7 | Low | `runTick` runs the `scheduler` system (which wears the camera) before the `finance` system (`theftNight`). A camera at condition 1 wears to 0 before `theftDeterrenceFactor` is computed, so it contributes no deterrence on the very Night it monitored. | Evaluate deterrence before wear (e.g. stamp `monitoredLastNight` / compute the theft factor from pre-wear asset state) or exclude the wear step from the deterrence read for that Night. Regression: condition-1 camera on the theft Night still applies the 0.25 share. |
| SC-M8 | Low | `get_automation_status` exposes rules, condition, service and load but not `lastAutomationNight` / last execution; only `projectAutomationView.lastRun` and `get_power_status.lastNightExecutions` show it. | Add `lastNight: state.extendedSystems?.lastAutomationNight ?? null` to the status payload, matching `get_power_status`. Regression: after a bound Night the status tool reports `applied: true`. |
| SC-M9 | Low | `automationLabourHoursForState` (`automation-assets.ts:437`) sums `hoursSavedPerDay` over all installed assets without checking `conditionPct > 0`, so a worn-out camera still releases its 0.1 h/day into `overheadReserveHoursForState`. | Filter to `conditionPct > 0` (and, if SC-M1 is fixed, to bound assets) before crediting hours. Regression: a camera at 0% contributes 0 h/day to the reserve. |

## Notes on non-findings / confirmed behaviour

- The `AUTOMATION_SERVICE_DUE`/`AUTOMATION_ASSET_WORN_OUT` helpers are **not**
  test-only: `automationAssetConditionAlerts` has live callers in
  `get_automation_status` and the observation alert fan-in, and
  `lowGeneratorReserveAlert` has live callers in `get_power_status` and
  `buildObservationTail`.
- The camera's own Night effect is honestly `notice_only`; its value is the
  indirect `theftDeterrenceFactor` seam consumed by `theftNight`.
- The "second camera adds nothing" caveat is unreachable through the public
  path because `buyAutomationAsset` refuses a duplicate `security_camera`
  (`PRECONDITION_FAILED` / reason `ALREADY_INSTALLED`).
- Economic non-viability is reported under the economic result and stage 12,
  not as a correctness defect.

## Regression scenario pair required for every finding

Each fix above must ship with:

- a **positive** fixed-seed scenario that exercises the intended path (for
  example: bound powered camera reduces a simulated theft posting; an unbound
  camera does not), and
- a **negative** scenario that proves the guard (for example: worn-out or
  unpowered camera leaves the loss at the undiscounted amount; duplicate
  purchase posts nothing; sale below full condition reconciles the ledger).

No fixed-seed dispatcher probe was run in this pass, so these scenarios remain
proposed.

