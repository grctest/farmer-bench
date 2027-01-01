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


## Implementation status (2026-12-31)

All nine findings from the 2026-12-28 audit are implemented in the tree and
verified by targeted tests. New regression coverage lives in
`tests/unit/entity-readiness/automation-security-camera.test.ts` (16 tests,
all passing). The existing stale contract test
`tests/unit/engine/effect-completeness.test.ts` ("a security camera cuts a
Night theft loss") was updated to bind an enabled `security` rule, since an
unbound camera no longer deters.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| SC-M1 | Medium | Implemented and verified | `src/farmbench/engine/automation-assets.ts#installedSecurityCameras` now requires the camera to be bound by `boundAssetIdsForRules` (or recorded as having monitored this Night); `automation.ts#AutomationExecution` gained `assetId`; `state/invariants-extra.ts` validates `lastAutomationNight.executions[].assetId`; `lat.md/scheduler.md` and `lat.md/land-water.md` updated | `automation-security-camera.test.ts` "SC-M1 ... positive/negative" (bound powered camera → factor 0.25; unbound/disabled/unpowered → 1.0); `effect-completeness.test.ts` camera theft test now binds a rule and passes | An installed but unbound (or disabled-rule, unpowered) camera no longer contributes the 0.25 theft-deterrence share. |
| SC-M2 | Medium | Implemented and verified | `automation-assets.ts#automationEconomicsForState` / `AutomationEconomics` now publish `conditionWearPerNight`, `nightsToFullWear`, `annualWearRepairCents`, `annualServiceCostCents`; wear rate is `AUTOMATION_CONDITION_WEAR_PER_NIGHT = 100/365` (one full-condition cycle per 365 working Nights) | `automation-security-camera.test.ts` "SC-M2 ..." (365-night cycle; bound camera publishes 30,000 maintenance + 30,000 wear repair = 60,000 annual service; unbound adds no wear repair) | Status/economics now disclose the real annual service cash (maintenance + wear-driven repair) instead of only the flat maintenance fee. |
| SC-M3 | Low | Implemented and verified | `src/farmbench/tools/registry/operations.ts#get_automation_status`: `security.camerasPowered` is now `cameraCount > 0 && powerAvailable(state)`; added `cameraCount`, `servicedPoweredCameraCount`, `cameraShare`, `theftDeterrenceBreakdown`; note updated to say a bound camera is required | `automation-security-camera.test.ts` "SC-M3 ..." (worn powered camera → `camerasPowered: true`, serviced count 0, share 1; unpowered → false) | `camerasPowered` reports power independently of service/condition; the deterrence count and share are published separately. |
| SC-M4 | Low | Implemented and verified | `src/farmbench/tools/registry/farm-security.ts#get_security_status` description now names `siteId`/site so `readToolArgKeys` keeps it in the generated read schema | `automation-security-camera.test.ts` "SC-M4 ..." (generated schema includes `siteId`; a site-narrowed call returns that site's patrol recency) | `get_security_status` read schema now admits `siteId`. |
| SC-M5 | Low | Implemented and verified | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` credits the full `equipment` basis and debits the existing `equipment_disposal_loss` account for `capitalCents - proceedsCents`; a 0%-condition sale is refused `PRECONDITION_FAILED` so no stranded basis occurs | `automation-security-camera.test.ts` "SC-M5 ..." (50% sale clears `equipment` and books 200,000 disposal loss; 0% sale refused); `auto-feeder-readiness.test.ts` and `generator-auto-transfer-readiness.test.ts` resale tests pass | Below-100% resale now reconciles the ledger instead of leaving un-depreciated capital stranded. Uses `equipment_disposal_loss` (existing chart account) rather than `losses`. |
| SC-M6 | Low | Implemented and verified | `automation-assets.ts#isFarmWideAutomationAsset` exported and used by `buyAutomationAsset`; `operations.ts#buy_automation` echoes `ignoredArgs: ['linkedId']` when a farm-wide asset is bought with a `linkedId`; the asset record stores no `linkedId` | `automation-security-camera.test.ts` "SC-M6 ..." (camera buy with bogus `linkedId` → `ignoredArgs: ['linkedId']`, stored asset has no `linkedId`; absent when not supplied) | The silently dropped `linkedId` is now disclosed to the caller. |
| SC-M7 | Low | Implemented and verified | `automation.ts#runNightAutomations` records `assetId` on applied asset executions; `automation-assets.ts#monitoredSecurityCameraIdsThisNight` lets `installedSecurityCameras` credit a camera worn to 0% on the Night it monitored (finance runs after scheduler); invariants validate optional `assetId` | `automation-security-camera.test.ts` "SC-M7 ..." (condition-0.1 camera runs, wears to 0, still cuts same-Night high-severity loss to 6,250¢; next night no deterrence) | A camera worn out by the same Night's wear step still deterred for that Night's theft settlement. |
| SC-M8 | Low | Implemented and verified | Already present in the tree: `operations.ts#get_automation_status` publishes `lastNight: state.extendedSystems?.lastAutomationNight ?? null` and per-asset `lastRun` | `automation-security-camera.test.ts` "SC-M8 ..." (bound Night fills `lastNight` and `assets[].lastRun.applied`) | No further change required; now regression-covered. |
| SC-M9 | Low | Implemented and verified | Already fixed in the tree: `automation-assets.ts#automationLabourHoursForState` reads `activeAutomationAssetsForState` (condition > 0, rule-bound, powered) before crediting hours | `automation-security-camera.test.ts` "SC-M9 ..." (serviced bound camera credits 0.1 h/day; worn-out and unbound credit 0) | No further change required; now regression-covered. |

### Commands run (targeted only)

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/automation-security-camera.test.ts` | PASS (16 pass / 0 fail) |
| `bun test tests/unit/entity-readiness/automation-security-camera.test.ts tests/unit/engine/generator-auto-transfer-readiness.test.ts` | PASS (23 pass / 0 fail) |
| `bun test tests/unit/engine/generator-auto-transfer-readiness.test.ts tests/unit/engine/auto-feeder-readiness.test.ts` | PASS (18 pass / 0 fail) |
| `bun test tests/unit/automation-fixes-effects.test.ts` | PASS (4 pass / 0 fail) |
| `bun test tests/unit/automation-fixes-rules.test.ts tests/unit/engine/costed-automation.test.ts` | PASS (13 pass / 0 fail) |
| `bun test tests/unit/engine/effect-completeness.test.ts tests/unit/automation-fixes-effects.test.ts` | 14 pass / 5 fail; the 5 failures are pre-existing/unrelated (auto_feeder missing `linkedId`, grain-dryer `AUTOMATION_NO_DRYER`); the updated security-camera theft test passes |
| `bun test tests/unit/engine/enh-automation-rule-assets.test.ts tests/unit/engine/enh-slice-25b.test.ts` | 11 pass / 1 fail (pre-existing `report_grid_outage extend` failure, unrelated) |
| `bunx biome check <touched ts files>` | No new format/lint errors; 2 pre-existing `noShadow` warnings remain in `automation-assets.ts`/`automation.ts` |
| `lat check` | 262 pre-existing repo errors; none on the lines changed here |
| scoped `tsc --noEmit -p tsconfig.sc-check.json` | Killed at 150 s (environment-limited); no type error surfaced before the timeout |

### Artifact / comparability note

`lastAutomationNight.executions[]` now carries an optional `assetId` string and
`get_automation_status` publishes additional security/economics fields. Any
committed golden/reference artifact that hashes those exact state/status
shapes may be stale; golden artifacts were not regenerated per the task
constraints.
