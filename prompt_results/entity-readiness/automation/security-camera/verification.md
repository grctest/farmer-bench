# Verification

Source verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No fixed-seed dispatcher probe was run, so no `runtime-probed` claim is
made.

## Evidence classes

- `source-verified` — every claim in this report.
- `committed-artifact` — not used for current status.
- `runtime-probed` — none.
- `historical` — used only to note stale findings were re-checked.

## Resolved anchors (prompt section 4)

| Anchor | File | Line | Exported | Live caller confirmed |
|---|---|---|---|---|
| `AUTOMATION_ASSET_KINDS` | `src/farmbench/engine/automation-profiles.ts` | 6 | yes | re-exported by `automation-assets.ts`; drives `automationRuleAssets` |
| `AUTOMATION_ASSET_PROFILES` | `src/farmbench/engine/automation-profiles.ts` | 58 | yes | `buyAutomationAsset`, `useAutomationAsset`, status tool |
| `AUTOMATION_POWER_KW` | `src/farmbench/engine/automation-profiles.ts` | 187 | yes | `installedAutomationLoadKw`, `projectAutomationView` |
| `MAX_AUTOMATION_ASSETS` | `src/farmbench/engine/automation-assets.ts` | 63 | yes | `buyAutomationAsset`, `assertLeverageState` |
| `scaleFor` | `src/farmbench/engine/automation-assets.ts` | 83 | yes | via `scaleForAsset` → `buyAutomationAsset` |
| `scaleForAsset` | `src/farmbench/engine/automation-assets.ts` | 121 | yes | `buyAutomationAsset`, `buy_automation` result data |
| `buyAutomationAsset` | `src/farmbench/engine/automation-assets.ts` | 152 | yes | `buy_automation` (`operations.ts:767`) |
| `useAutomationAsset` | `src/farmbench/engine/automation-assets.ts` | 268 | yes | `automation.ts:260` (`executeAutomationAsset`) |
| `automationLoadKw` | `src/farmbench/engine/automation-assets.ts` | 297 | yes | status tool, observation views, power notices |
| `automationLoadWithinBackup` | `src/farmbench/engine/automation-assets.ts` | 305 | yes | `runNightAutomations`, status tool, observation views |
| `assetForRule` | `src/farmbench/engine/automation-assets.ts` | 381 | yes | `runNightAutomations`, `boundAssetIdsForRules`, capacity |
| `installedSecurityCameras` | `src/farmbench/engine/automation-assets.ts` | 354 | yes | `theftDeterrenceBreakdown`, status tool, observation views |
| `serviceAutomationAsset` | `src/farmbench/engine/automation-assets.ts` | 549 | yes | `service_automation` (`operations.ts:882`) |
| `sellAutomationAsset` | `src/farmbench/engine/automation-assets.ts` | 602 | yes | `sell_automation` (`operations.ts:831`) |
| `automationServiceObservation` | `src/farmbench/engine/automation-assets.ts` | 725 | yes | `get_automation_status`, `projectAutomationView`, `automationAssetConditionAlerts` |
| `automationAssetConditionAlerts` | `src/farmbench/engine/automation-assets.ts` | 844 | yes | `get_automation_status`, `buildObservationTail` alert fan-in |
| `AUTOMATION_ASSET_EFFECTS` | `src/farmbench/engine/automation-assets.ts` | 786 | yes | `get_automation_status`, `automationRuleAssets` |
| `runNightAutomations` | `src/farmbench/engine/automation.ts` | 565 | yes | `createSchedulerSystem` (`scheduler/index.ts:2324`) |
| `applyAutomationEffect` | `src/farmbench/engine/automation-effects.ts` | 999 | yes | `executeAutomationAsset` (`automation.ts:242`) |
| `powerAvailable` | `src/farmbench/engine/power-system.ts` | 268 | yes | `automationLoadWithinBackup`, `installedSecurityCameras`, `automation.ts` |
| `generatorUsable` | `src/farmbench/engine/power-system.ts` | 165 | yes | `powerAvailable`, `derivePowerAvailabilityFactor`, `advancePowerNight` |
| `advancePowerNight` | `src/farmbench/engine/power-system.ts` | 427 | yes | `runNightAutomations` tail |
| `theftDeterrenceFactor` | `src/farmbench/engine/farm-security.ts` | 563 | yes | `theftNight` (`transfers-night.ts:227`), status views |
| `theftDeterrenceBreakdown` | `src/farmbench/engine/farm-security.ts` | 503 | yes | `theftDeterrenceFactor`, `securityStatusView` |
| `theftNight` | `src/farmbench/engine/finance/transfers-night.ts` | 198 | yes | `createFinanceSystem` (`finance-system.ts:171`) |
| `lowGeneratorReserveAlert` | `src/farmbench/engine/power-system.ts` | 914 | yes | `get_power_status`, `buildObservationTail` |
| `buildObservation` | `src/farmbench/engine/observe.ts` | 5509 | yes | runner / observation providers |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts` | 150 | yes | purchase, service, maintenance, theft |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | 256 | yes | `runTick` |
| `assertLeverageState` | `src/farmbench/engine/state/invariants-extra.ts` | 393 | yes | `assertStateInvariants` domain entry |

## Caller check on the "test-only" suspicion

Refuted from source:

- `automationServiceObservation` is called by `get_automation_status`
  (`operations.ts:980`) and by `projectAutomationView`
  (`observe-views.ts:3867`), which `projectInfrastructureView` embeds in
  `buildObservationTail` (`observe-views.ts:3997`).
- `automationAssetConditionAlerts` is called by `get_automation_status`
  (`operations.ts:981`) and by the observation alert fan-in
  (`observe-views.ts:7643`).
- `lowGeneratorReserveAlert` is called by `get_power_status`
  (`operations.ts:1086`) and by `buildObservationTail` (`observe-views.ts:7598`).

All three have live, provider-visible callers.

## Prompt file aliases

- `src/farmbench/tools/registry/operations.ts#buyAutomationAsset` is the
  import alias of `automation-assets.ts#buyAutomationAsset`; the symbol is
  defined in `automation-assets.ts:152` and imported in `operations.ts:20`.

## lat.md documents read

`scheduler.md`, `land-water.md`, `weather.md`, `community-welfare.md`,
`enterprise-economics.md`, `scoring.md`, `finance-night.md`,
`environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, plus root `README.md` and `CHANGELOG.md`.

## Summary

- Prompt anchors checked: 30; missing: 0; zero-caller: 0.
- Test-only suspicion: refuted for all three named helpers.
- Cited `lat.md` documents present: 13/13.
- Runtime probe: not run (no operator authorization).
- Findings recorded: 2 Medium, 7 Low, 0 Critical, 0 High.


## Post-implementation verification (2026-12-31)

All checks below were run against the fixed tree; only targeted files were
executed (no full suite, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/automation-security-camera.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/entity-readiness/automation-security-camera.test.ts tests/unit/engine/generator-auto-transfer-readiness.test.ts` | 23 pass / 0 fail |
| `bun test tests/unit/engine/generator-auto-transfer-readiness.test.ts tests/unit/engine/auto-feeder-readiness.test.ts` | 18 pass / 0 fail |
| `bun test tests/unit/automation-fixes-effects.test.ts` | 4 pass / 0 fail |
| `bun test tests/unit/automation-fixes-rules.test.ts tests/unit/engine/costed-automation.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/engine/effect-completeness.test.ts tests/unit/automation-fixes-effects.test.ts` | 14 pass / 5 fail (5 failures pre-existing and unrelated: auto_feeder purchase without `linkedId`, grain-dryer `AUTOMATION_NO_DRYER`; the security-camera theft test passes) |
| `bun test tests/unit/engine/enh-automation-rule-assets.test.ts tests/unit/engine/enh-slice-25b.test.ts` | 11 pass / 1 fail (pre-existing `report_grid_outage extend` failure, unrelated) |
| `bunx biome check src/farmbench/engine/automation-assets.ts src/farmbench/engine/automation.ts src/farmbench/tools/registry/operations.ts src/farmbench/tools/registry/farm-security.ts tests/unit/entity-readiness/automation-security-camera.test.ts tests/unit/engine/effect-completeness.test.ts` | No new errors; 2 pre-existing `noShadow` warnings |
| `lat check` | 262 pre-existing repo errors; none introduced by this change |
| scoped `tsc --noEmit -p tsconfig.sc-check.json` | Killed at 150 s (environment-limited) |

Regression coverage for each finding is in
`tests/unit/entity-readiness/automation-security-camera.test.ts`
(SC-M1..SC-M9, positive and negative arms). Runtime dispatcher probes were
not run (consistent with the original audit's no-probe evidence class).
