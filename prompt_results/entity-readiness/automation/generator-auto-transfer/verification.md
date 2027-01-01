# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe, `bun test` invocation, full check chain or live model
provider call was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Line | Evidence class |
|---|---|---|---:|---:|---|
| `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | yes | 58 | source-verified |
| `src/farmbench/engine/automation-profiles.ts#AUTOMATION_POWER_KW` | yes | yes | yes | 187 | source-verified |
| `src/farmbench/engine/automation-profiles.ts#automationRepairCostCents` | yes | yes | yes | 170 | source-verified |
| `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS` | yes | yes | yes | 63 | source-verified |
| `src/farmbench/engine/automation-assets.ts#scaleFor` | yes | yes | yes | 83 | source-verified |
| `src/farmbench/engine/automation-assets.ts#scaleForAsset` | yes | yes | yes | 121 | source-verified |
| `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | yes | yes | yes | 152 | source-verified |
| `src/farmbench/engine/automation-assets.ts#useAutomationAsset` | yes | yes | yes | 268 | source-verified |
| `src/farmbench/engine/automation-assets.ts#automationLoadKw` | yes | yes | yes | 297 | source-verified |
| `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup` | yes | yes | yes | 305 | source-verified |
| `src/farmbench/engine/automation-assets.ts#automationBackupCoversLoad` | yes | yes | yes | 314 | source-verified |
| `src/farmbench/engine/automation-assets.ts#pausedAutomationAssetsForState` | yes | yes | yes | 335 | source-verified |
| `src/farmbench/engine/automation-assets.ts#assetsForRuleKind` | yes | yes | yes | 366 | source-verified |
| `src/farmbench/engine/automation-assets.ts#assetForRule` | yes | yes | yes | 381 | source-verified |
| `src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules` | yes | yes | yes | 414 | source-verified |
| `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState` | yes | yes | yes | 437 | source-verified |
| `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` | yes | yes | yes | 471 | source-verified |
| `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` | yes | yes | yes | 549 | source-verified |
| `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | yes | yes | yes | 602 | source-verified |
| `src/farmbench/engine/automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` | yes | yes | yes | 700 | source-verified |
| `src/farmbench/engine/automation-assets.ts#automationServiceObservation` | yes | yes | yes | 725 | source-verified |
| `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_EFFECTS` | yes | yes | yes | 786 | source-verified |
| `src/farmbench/engine/automation-assets.ts#automationRuleAssets` | yes | yes | yes | 812 | source-verified |
| `src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts` | yes | yes | yes | 844 | source-verified |
| `src/farmbench/engine/automation.ts#executeAutomationAsset` | yes | yes (internal) | no | 228 | source-verified |
| `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` | yes | yes (internal) | no | 273 | source-verified |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | yes | 565 | source-verified |
| `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` | yes | yes | yes | 999 | source-verified |
| `src/farmbench/engine/power-system.ts#GENERATOR_LOW_RESERVE_NIGHTS` | yes | yes | yes | 115 | source-verified |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | yes | 118 | source-verified |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` | yes | yes | yes | 119 | source-verified |
| `src/farmbench/engine/power-system.ts#generatorUsable` | yes | yes | yes | 165 | source-verified |
| `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` | yes | yes | yes | 194 | source-verified |
| `src/farmbench/engine/power-system.ts#generatorReserveHoursForState` | yes | yes | yes | 208 | source-verified |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | 268 | source-verified |
| `src/farmbench/engine/power-system.ts#reportGridOutage` | yes | yes | yes | 281 | source-verified |
| `src/farmbench/engine/power-system.ts#generatorBurnForNight` | yes | yes | yes | 376 | source-verified |
| `src/farmbench/engine/power-system.ts#generatorNightFuelLitres` | yes | yes | yes | 391 | source-verified |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes | 427 | source-verified |
| `src/farmbench/engine/power-system.ts#installGenerator` | yes | yes | yes | 571 | source-verified |
| `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert` | yes | yes | yes | 914 | source-verified |
| `src/farmbench/engine/scoring.ts#automationCapitalCents` | yes | yes (internal) | no | 376 | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 256 | source-verified |
| `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` | yes | yes | yes | 393 | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 83 | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 5509 | source-verified |
| `src/farmbench/engine/observe-views.ts#buildObservationTail` | yes | yes | yes | 7459 | source-verified |
| `src/farmbench/engine/observe-views.ts#projectAutomationView` | yes | yes | yes | 3866 | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 150 | source-verified |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 1006 | source-verified |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 1092 | source-verified |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 1208 | source-verified |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 252 | source-verified |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 354 | source-verified |

## Public tools and schemas

| Tool | Registry location | Phase | Required alternatives | Keys (provider) |
|---|---|---|---|---|
| `buy_automation` | `registry/operations.ts` 767 | `M/A/E` | none (handler validates kind) | `action`, `assetKind`, `kind`, `linkedId` + common |
| `set_automation` | `registry/operations.ts` 466 | `M/A/E` | none (handler validates kind) | JSON keys + `assetId` via `AUTOMATION_HANDLER_ARG_KEYS` |
| `service_automation` | `registry/operations.ts` 882 | `M/A/E` | none | `action`, `assetId` + common |
| `sell_automation` | `registry/operations.ts` 831 | `M/A/E` | none | explicit schema `assetId` + common |
| `get_automation_status` | `registry/operations.ts` 940 | `*` | — | `action` |
| `report_grid_outage` | `registry/operations.ts` 996 | `*` | `days` (`REQUIRED_TOOL_ARGS`) | explicit `days`, `cause`, `extend` |
| `get_power_status` | `registry/operations.ts` 1045 | `*` | — | explicit `generatedKwh` |
| `refuel_generator` | `registry/infrastructure.ts` 788 | `M/A/E` | — | explicit `litres` |

All eight are registered once and admitted by `providerVisibleTools`; none has
a placeholder, shadow registration, prerequisite domain or `available`
predicate that would hide it from a valid farm.

## Named helper callers

| Symbol | Live callers | Test-only? |
|---|---|---|
| `automationServiceObservation` | `registry/operations.ts` 980; `observe-views.ts` 3867; `automationAssetConditionAlerts` 849 | No |
| `automationAssetConditionAlerts` | `registry/operations.ts` 981; `observe-views.ts` 7643 | No |
| `lowGeneratorReserveAlert` | `registry/operations.ts` 1086; `observe-views.ts` 7598 | No |
| `pausedAutomationAssetsForState` | `observe-views.ts` 3988 | No |
| `installGenerator` | `automation-assets.ts` 253 (`buyAutomationAsset`); `registry/infrastructure.ts` 242 (infrastructure generator without transfer) | No |
| `reportGridOutage` | `registry/operations.ts` 1013; `engine/events.ts` (outage events and background roll) | No |

## `lat.md` references used

Read: root `README.md`, `CHANGELOG.md`, and non-test `lat.md/**` (including
`tests` excluded from design evidence):

- `lat.md/scheduler.md` — work orders, capacity, standing night automations
- `lat.md/land-water.md` — power, utilities, farm security
- `lat.md/machinery-labor.md` — automation and energy entities
- `lat.md/environmental-systems.md` — storm outages, weather, reachability
- `lat.md/enterprise-economics.md` — capital/price authority
- `lat.md/scoring.md` — NAV buckets, forced liquidation
- `lat.md/finance-night.md` — Night settlement order
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `lat.md/weather.md`, `lat.md/community-welfare.md` — context for the enterprises served

Drift observed between docs and source (not an entity defect): the design
documentation states `GRID_OUTAGE_ANNUAL_PROBABILITY` 0.20, while current
source publishes 0.25 (`src/farmbench/engine/events.ts` line 94). The generator
loop is unaffected.

## Runtime status

- No `bun test`, no full check chain, no live provider, no fixed-seed
  dispatcher probe.
- Every behavioural statement in this report is `source-verified`; committed
  tests named in the report are `committed-artifact` references only and do not
  prove today's dispatcher behaviour.

## Implementation verification (2026-12-30)

The report's source-only audit was followed by targeted implementation and
focused regression testing. The following commands were run from the repository
root:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/generator-auto-transfer-readiness.test.ts` | PASS — 7 pass, 0 fail (new regression suite covering F-01–F-06) |
| `bun test tests/unit/engine/enh-power-continuity.test.ts` | PASS — 8 pass, 0 fail |
| `bun test tests/unit/w3-power.test.ts` | PASS — 6 pass, 0 fail |
| `bun test tests/unit/automation-fixes-effects.test.ts` | PASS — 4 pass, 0 fail |
| `bun test tests/unit/automation-fixes-rules.test.ts` | FAIL — 7 pass, 1 fail in unrelated `F8` test: the test sets `finance.cashCents` to zero without a matching ledger posting, so the dispatcher's pre-existing invariant rejects it with `ledger cash must equal the finance cash balance`. The changed `buyAutomationAsset` path did not introduce this failure. |
| `bun test tests/unit/engine/enh-slice-27b.test.ts` | FAIL — 8 pass, 1 fail in unrelated drainage regime test (`pondDepthMm` expected but `undefined`). The changed automation/power code did not touch that path. |
| `bunx biome check <touched files>` | PASS — no errors; 2 pre-existing `noShadow` warnings in `automation-assets.ts` and `automation.ts` |
| `bun run types` | Environment-limited — terminated after ~90 seconds with no result; the repository-wide `tsc --noEmit` check was too slow for this run. |
| `bunx lat check` | Repository-wide check remains FAIL with pre-existing broken wiki links and unrelated test-spec mismatches. A filtered rerun after adding the new test's `@lat` marker showed no errors in the touched files or new test spec. |

The new regression suite exercises the public `buy_automation` and
`get_power_status` tools as well as the Night loop and engine helpers. The
focused checks do not constitute a fixed-seed 365-day dispatcher run, and no
golden/reference artifacts were regenerated.

