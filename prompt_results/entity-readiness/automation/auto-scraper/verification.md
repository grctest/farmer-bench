# Verification — `auto_scraper`

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe was run.

## Evidence classes

| Class | Used | Note |
|---|---|---|
| `source-verified` | Yes — all section-3 stage claims | Read current files and traced callers |
| `committed-artifact` | Optional cross-check only | The cited unit tests were read, not executed |
| `runtime-probed` | No | Explicitly not performed |
| `historical` | Only for stale-finding re-checks | Prior findings checked against current source |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller | Occurrences |
|---|---|---:|---:|---|---:|
| `automation-profiles.ts#AUTOMATION_ASSET_KINDS` | yes | yes | yes | automation-assets, status, docs | 7 |
| `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | yes | buy/status/night | 35 |
| `automation-profiles.ts#automationRepairCostCents` | yes | yes | yes | serviceAutomationAsset, service observation | 4 |
| `automation-assets.ts#MAX_AUTOMATION_ASSETS` | yes | yes | yes | invariants, buy | 6 |
| `automation-assets.ts#scaleFor` | yes | yes | yes | scaleForAsset | 2 |
| `automation-assets.ts#scaleForAsset` | yes | yes | yes | buyAutomationAsset, buy_automation refusal | 6 |
| `automation-assets.ts#buyAutomationAsset` | yes | yes | yes | `buy_automation` handler | 3 |
| `automation-assets.ts#useAutomationAsset` | yes | yes | yes | `executeAutomationAsset` Night loop | 3 |
| `automation-assets.ts#serviceAutomationAsset` | yes | yes | yes | `service_automation` handler | 3 |
| `automation-assets.ts#sellAutomationAsset` | yes | yes | yes | `sell_automation` handler | 3 |
| `automation-assets.ts#automationLoadKw` | yes | yes | yes | status, observation, tests | 10 |
| `automation-assets.ts#automationLoadWithinBackup` | yes | yes | yes | Night gate, status, paused list | 12 |
| `automation-assets.ts#assetForRule` | yes | yes | yes | runNightAutomations, boundAssetIdsForRules | 11 |
| `automation-assets.ts#boundAssetIdsForRules` | yes | yes | yes | Night loop, observation | 5 |
| `automation-assets.ts#automationLabourHoursForState` | yes | yes | yes | capacity, Night labour charge, status | 10 |
| `automation-assets.ts#chargeAutomationAnnualMaintenance` | yes | yes | yes | runNightAutomations | 3 |
| `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` | yes | yes | yes | status, service observation, tests | 7 |
| `automation-assets.ts#automationServiceObservation` | yes | yes | yes | `get_automation_status`, `projectAutomationView` | 6 |
| `automation-assets.ts#automationAssetConditionAlerts` | yes | yes | yes | `get_automation_status`, observation alert fan-in | 5 |
| `automation-assets.ts#pausedAutomationAssetsForState` | yes | yes | yes | `projectInfrastructureView` | 3 |
| `automation.ts#runNightAutomations` | yes | yes | yes | `createSchedulerSystem` (Night) | 4 |
| `automation-effects.ts#applyAutomationEffect` | yes | yes | yes | `executeAutomationAsset` | 5 |
| `automation-effects.ts#AUTO_SCRAPER_CLEARED_SHARE` | yes | yes | no (const) | `autoScraping` | 3 |
| `power-system.ts#powerAvailable` | yes | yes | yes | many callers, Night gate, status | 42 |
| `power-system.ts#generatorUsable` | yes | yes | yes | `powerAvailable`, `generatorReserveHoursForState` | 5 |
| `power-system.ts#advancePowerNight` | yes | yes | yes | runNightAutomations, finance | 3 |
| `power-system.ts#installGenerator` | yes | yes | yes | buyAutomationAsset (generator only) | 5 |
| `power-system.ts#lowGeneratorReserveAlert` | yes | yes | yes | `get_power_status`, observation alert fan-in | 5 |
| `operations.ts` `buy_automation` handler | yes | yes | n/a (tool entry) | registry | 1 |
| `operations.ts` `set_automation` handler | yes | yes | n/a (tool entry) | registry | 1 |
| `operations.ts` `sell_automation` handler | yes | yes | n/a (tool entry) | registry | 1 |
| `operations.ts` `service_automation` handler | yes | yes | n/a (tool entry) | registry | 1 |
| `operations.ts` `get_automation_status` handler | yes | yes | n/a (tool entry) | registry | 1 |
| `operations.ts` `report_grid_outage` handler | yes | yes | n/a (tool entry) | registry | 1 |
| `operations.ts` `get_power_status` handler | yes | yes | n/a (tool entry) | registry | 1 |
| `observe.ts#buildObservation` | yes | yes | yes | runner | 16 |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | many | 516 |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | tick/snapshots | 28 |
| `state/invariants-extra.ts#assertLeverageState` | yes | yes | yes | invariants hub `leverage` domain | 3 |
| `state/manure-invariants.ts#assertManureStorageMassConservation` | yes | yes | yes | invariants hub `manure storage` | 4 |

`operations.ts` exports tool entries, not engine functions; the engine
`buyAutomationAsset` symbol is imported and exported from
`automation-assets.ts` (the earlier "not exported" stub finding is incorrect).

## Tool registrations

Each tool name is registered exactly once in `src/farmbench/tools/` (no shadow
or placeholder duplicate):

| Tool | Registry entry | Domain | Phase | Schema |
|---|---|---|---|---|
| `set_automation` | `operations.ts` order 59.5 | operations | M/A/E | generated closed + `assetId` fallback |
| `buy_automation` | `operations.ts` order 76 | operations | M/A/E | generated closed (`assetKind`/`kind`/`linkedId`) |
| `sell_automation` | `operations.ts` order 76.5 | operations | M/A/E | `schemaWithExtraArgs` (`assetId`) |
| `service_automation` | `operations.ts` order 77 | operations | M/A/E | generated closed (`assetId`) |
| `get_automation_status` | `operations.ts` order 78 | operations | `*` | generated closed |
| `report_grid_outage` | `operations.ts` order 79 | operations | `*` | `schemaWithExtraArgs` (`days` 1–30, `cause`, `extend`) |
| `get_power_status` | `operations.ts` order 80 | operations | `*` | `schemaWithExtraArgs` (`generatedKwh`) |

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
`availableToolsForState` → `invokeTool`/`invokeToolCore`
(`normalizeToolArgKeys`, `validateToolArgs`, handler) was traced in source.
All seven tools have no `available`/`prerequisite` predicate; `get_*` and
phase-`*` tools are reachable in every phase.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scheduler.md` (Standing night automations, Capital automation, Crew capacity caveat) | yes |
| `lat.md/land-water.md` (Farm utilities, Infrastructure inventory and power) | yes |
| `lat.md/weather.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` (`automation-assets.ts#scaleForAsset`, maintenance) | yes |
| `lat.md/providers.md` (`NOTICE_TOOL_BY_CODE`) | yes — stale worn-out mapping recorded as AS-L5 |

## Document drift found

`lat.md/providers.md:100` says `NOTICE_TOOL_BY_CODE` sends
`AUTOMATION_ASSET_WORN_OUT` to `buy_automation`. Current source
(`src/farmbench/engine/observe-alerts.ts:5577`) maps it to
`service_automation`. Recorded as AS-L5.

## Method

- Read the required non-test `lat.md` docs (`scheduler`, `land-water`,
  `weather`, `community-welfare`, `enterprise-economics`, `scoring`,
  `finance-night`, `environmental-systems`, `tool-catalog`, `tool-domains`,
  `tool-plumbing`, `tools`), plus `README.md` and `CHANGELOG.md`; no `plans/` or
  `deferred/` status was used.
- Traced every section-3 stage from `TOOL_REGISTRY` through handler, engine
  mutation, Night caller, observation, ledger/NAV and invariants.
- Checked schema parity, aliases, duplicate registrations, rejections, units,
  phase gates, year-boundary persistence and exact profile constants.
- No source, tests, catalogs, configuration or `lat.md/` files were modified.
- No `bun test`, full check chain or model provider was run; the runtime path
  was not re-probed.

## Post-implementation verification (2026-12-30)

Commands run for the remaining AS-M3, AS-L4 and AS-L5 fixes plus regression
tests for every finding:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/auto-scraper-readiness.test.ts tests/unit/engine/auto-feeder-readiness.test.ts` | pass — 18 tests, 0 fail (79 assertions) |
| `bun test tests/unit/engine/automation-rules.test.ts` | 3 pass, 1 pre-existing unrelated failure (`no rules is a strict no-op` strict object identity; not in the auto_scraper finding set) |
| `bunx biome check src/farmbench/tools/registry/operations.ts src/farmbench/engine/state/invariants-extra.ts tests/unit/engine/auto-scraper-readiness.test.ts` | pass — checked 3 files, no errors |
| `bunx lat check` | ran; 260 pre-existing repo-wide latent link/section errors, no `lat.md/providers.md` error from the updated mapping |

Files changed in this pass:

- `src/farmbench/tools/registry/operations.ts` — `set_automation` default
  rule-id conflict refusal (AS-M3).
- `src/farmbench/engine/state/invariants-extra.ts` — `assertLeverageState`
  head-based automation asset `linkedId` resolution (AS-L4).
- `lat.md/providers.md` — `NOTICE_TOOL_BY_CODE` worn-out/advisory mapping
  sentence (AS-L5).
- `tests/unit/engine/auto-scraper-readiness.test.ts` — new end-to-end
  regression coverage for AS-M1..AS-L4.

Evidence classes for this pass: targeted unit-test execution (not a full
fixed-seed 365-day dispatcher probe) plus source verification. No full suite,
golden regeneration, or long-running benchmark was executed.
