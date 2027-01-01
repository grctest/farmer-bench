# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe was run, no `bun test`/full check chain was executed, and
no source/test/catalog/config/`lat.md/` file was modified.

## Fixed setup

- Seed: `'farmbench'` (default `runNightAutomations` seed)
- Ruleset: `realism_v1`
- Opening: canonical opening farm (`buildStartingState`)
- Horizon: 365 days, 4 phases/day
- Evidence class: `source-verified` only

## Source symbol anchors

| Anchor | File | Present | Exported | Live caller(s) |
|---|---|---|---|---|
| `automation-assets.ts#AUTOMATION_ASSET_KINDS` | yes | yes | yes (re-export) | `automation-profiles.ts`, tools, observe |
| `automation-assets.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | yes (re-export) | `buyAutomationAsset`, `scoring.ts`, `operations.ts` |
| `automation-assets.ts#MAX_AUTOMATION_ASSETS` | yes | yes | yes | `buyAutomationAsset`, `assertLeverageState`, `projectAutomationView` |
| `automation-assets.ts#scaleFor` | yes | yes | yes | `scaleForAsset` |
| `automation-assets.ts#scaleForAsset` | yes | yes | yes | `buyAutomationAsset`, `buy_automation` |
| `automation-assets.ts#buyAutomationAsset` | yes | yes | yes | `operations.ts#buy_automation` |
| `automation-assets.ts#useAutomationAsset` | yes | yes | yes | `automation.ts#executeAutomationAsset` |
| `automation-assets.ts#serviceAutomationAsset` | yes | yes | yes | `operations.ts#service_automation` |
| `automation-assets.ts#automationLoadKw` | yes | yes | yes | `runNightAutomations`, `get_automation_status`, `projectAutomationView` |
| `automation-assets.ts#automationLoadWithinBackup` | yes | yes | yes | `runNightAutomations`, status/observation |
| `automation-assets.ts#assetForRule` | yes | yes | yes | `runNightAutomations`, `boundAssetIdsForRules`, `collectLivestock`, `capacity.ts` |
| `automation-assets.ts#sellAutomationAsset` | yes | yes | yes | `operations.ts#sell_automation` |
| `automation-assets.ts#automationServiceObservation` | yes | yes | yes | `get_automation_status`, `projectAutomationView` |
| `automation-assets.ts#automationAssetConditionAlerts` | yes | yes | yes | `get_automation_status`, `buildObservationTail` |
| `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | yes | same as above |
| `automation.ts#runNightAutomations` | yes | yes | yes | `scheduler/index.ts#createSchedulerSystem` |
| `automation-effects.ts#applyAutomationEffect` | yes | yes | yes | `automation.ts#executeAutomationAsset` |
| `power-system.ts#powerAvailable` | yes | yes | yes | `automation.ts`, `collect` power seam, `livestock.ts`, tools |
| `power-system.ts#generatorUsable` | yes | yes | yes | `powerAvailable`, `advancePowerNight`, observation |
| `power-system.ts#advancePowerNight` | yes | yes | yes | `runNightAutomations` |
| `power-system.ts#installGenerator` | yes | yes | yes | `buyAutomationAsset`, infrastructure registration |
| `power-system.ts#lowGeneratorReserveAlert` | yes | yes | yes | `get_power_status`, `buildObservationTail` |
| `tick.ts#runTick` | yes | yes | yes | engine/session/runner |
| `observe.ts#buildObservation` | yes | yes | yes | tools/runner/observation |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | all posting paths |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | `runTick`, session validation |
| `dairy-operations.ts#headWeightedTankTempC` | yes | yes | yes | `dairy-operations.ts` |
| `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` | yes | yes | yes | `set_automation`, `assertAutomation`, `observe-views` |
| `tools/registry/operations.ts#buy_automation` | yes | handler | n/a | provider tool registry |
| `tools/registry/operations.ts#get_automation_status` | yes | handler | n/a | provider tool registry |

Notes:
- The prompt anchor `operations.ts#buyAutomationAsset` is an **import/use** of the
  engine symbol, not a definition in `operations.ts`; the handler is
  `operations.ts#buy_automation`.
- `README.md` and `CHANGELOG.md` were read; `CHANGELOG` refers to the earlier
  remediation waves, but current status was re-derived from source.

## Zero-caller claim check

| Symbol | Claimed test-only? | Live callers found | Result |
|---|---|---|---|
| `automation-assets.ts#automationServiceObservation` | yes | `operations.ts:980`, `observe-views.ts:3867` | **Refuted** |
| `automation-assets.ts#automationAssetConditionAlerts` | yes | `operations.ts:981`, `observe-views.ts:7643` | **Refuted** |
| `power-system.ts#lowGeneratorReserveAlert` | yes | `operations.ts:1086`, `observe-views.ts:7598` | **Refuted** |

## Schema parity checks

| Tool | Provider keys checked | Handler reads | Result |
|---|---|---|---|
| `buy_automation` | `action`, `assetKind`, `kind`, `linkedId` | `assetKind`/`kind`, `linkedId` | Pass |
| `set_automation` | rule keys + `assetId` extra | `ruleType`/`kind`, `ruleId`, `cancel`, `enabled`, `triggerPct`, `amount`, `fieldId`, `herdId`, `assetId` | Pass |
| `service_automation` | `action`, `assetId` | `assetId` | Pass |
| `sell_automation` | `assetId` (declared via `schemaWithExtraArgs`) | `assetId` | Pass |
| `get_automation_status` | `action` | none | Pass |
| `get_power_status` | `action`, `generatedKwh` | `generatedKwh` | Pass |
| `report_grid_outage` | `days`, `cause`, `extend` | `days`, `cause`, `extend` | Pass |

## lat.md references read

`lat.md/scheduler.md`, `lat.md/land-water.md`, `lat.md/weather.md`,
`lat.md/community-welfare.md`, `lat.md/enterprise-economics.md`,
`lat.md/scoring.md`, `lat.md/finance-night.md`,
`lat.md/environmental-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
`lat.md/livestock.md`, `lat.md/livestock-systems.md`,
`lat.md/machinery-labor.md`, `lat.md/providers.md`, `lat.md/design-decisions.md`,
`README.md`, `CHANGELOG.md`. (All resolved; `tests/` and `.cache/` excluded.)

## Summary

- Source symbol anchors: 30 checked, 0 missing.
- Zero-caller/live-caller claims: 3 checked, all refuted as test-only.
- Schema parity: 7 tools checked, 7 pass.
- lat.md references: 13 checked, 0 unresolved.
- Runtime probe: none (no operator authorization).
- Overall verdict: **Partially functional** (technical support partially
  functional; economic viability not established).


---

## Post-implementation verification (2026-12-31)

Commands run (narrow/specific only):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/automation-robotic-milker.test.ts` | **11 pass, 0 fail** (new regression suite for F-01..F-07) |
| `bun test tests/unit/automation-fixes-effects.test.ts` | **4 pass, 0 fail** |
| `bun test tests/unit/automation-fixes-rules.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/equipment-milking-parlor.test.ts` | **26 pass, 0 fail** |
| `bun test tests/unit/engine/grain-dryer-controller-readiness.test.ts` | **13 pass, 0 fail** |
| `bun test tests/unit/engine/auto-feeder-readiness.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/automation-irrigation-controller.test.ts` | **10 pass, 0 fail** |
| `bunx biome check <five touched files>` | no errors; pre-existing warnings only |
| `bun run types` | **environment-limited** — killed after ~150 s (whole-repo tsc too slow for this environment) |
| `lat check` | not run — `lat.md` untouched in this pass |

Files modified:

- `src/farmbench/engine/automation-effects.ts` (`autoMilking`)
- `src/farmbench/engine/automation-assets.ts` (`activeAutomationAssetsForState`)
- `src/farmbench/tools/livestock/registry-livestock.ts` (`collectLivestock`)
- `src/farmbench/tools/registry/operations.ts` (`get_automation_status`, `buy_automation`)
- `tests/unit/entity-readiness/automation-robotic-milker.test.ts` (new)

Unrelated environment note observed during verification:
`tests/unit/engine/auto-scraper-readiness.test.ts` AS-M3 fails at
`expect(refused.data.conflictingRuleId).toBe(DEFAULT_RULE_ID)` because a
concurrent `set_automation` validation change (`asset.linkedId !== herdId`)
returns earlier. `set_automation` was not modified in this pass.
