# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree for the `egg_collector` entity. No runtime probe was run (not authorized); all claims in this report are `source-verified` unless marked `committed-artifact`.

## Method

- Starting point: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool`.
- Followed each automation tool handler (`operations.ts`) into the engine (`automation-assets.ts`, `automation-profiles.ts`, `automation.ts`, `automation-effects.ts`, `power-system.ts`, `tick.ts`, `observe.ts`, `ledger.ts`, `scoring.ts`, `state/invariants*.ts`).
- Checked registration uniqueness (exactly one `name:'<tool>'` entry per tool), schema closure (generated fallback / `schemaWithExtraArgs`, `additionalProperties:false`), availability predicates (none for these operations tools), rejection/rollback paths, duplicate-id avoidance (`nextSequenceAfter` high-water), phase/horizon boundary (`advancePhase`), and persistence across a tick/year.
- Derived arithmetic from published constants and the animal/product catalog; no seed-dependent claims were made.

## Source symbols verified

| Symbol | File | Present |
|---|---|---|
| `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `AUTOMATION_POWER_KW`, `automationRepairCostCents` | `src/farmbench/engine/automation-profiles.ts` | yes |
| `MAX_AUTOMATION_ASSETS`, `scaleFor`, `scaleForAsset`, `buyAutomationAsset`, `useAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, `automationLoadKw`, `automationLoadWithinBackup`, `automationBackupCoversLoad`, `assetForRule`, `assetsForRuleKind`, `boundAssetIdsForRules`, `automationServiceObservation`, `automationAssetConditionAlerts`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `AUTOMATION_ASSET_EFFECTS`, `automationRuleAssets` | `src/farmbench/engine/automation-assets.ts` | yes |
| `runNightAutomations`, `executeAutomationAsset`, `chargeAutomationAnnualMaintenance` call site, `chargeAutomationLabourNight` | `src/farmbench/engine/automation.ts` | yes |
| `applyAutomationEffect`, `autoEggCollection`, `AUTO_EGG_DOZENS_PER_HEAD`, `EGG_CENTS_PER_DOZEN` | `src/farmbench/engine/automation-effects.ts` | yes |
| `powerAvailable`, `generatorUsable`, `installedAutomationLoadKw`, `advancePowerNight`, `reportGridOutage`, `installGenerator`, `lowGeneratorReserveAlert` | `src/farmbench/engine/power-system.ts` | yes |
| `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas` | `src/farmbench/tools/registry.ts` | yes |
| `set_automation` (59.5), `buy_automation` (76), `sell_automation` (76.5), `service_automation` (77), `get_automation_status` (78), `report_grid_outage` (79), `get_power_status` | `src/farmbench/tools/registry/operations.ts` | yes |
| `runTick` | `src/farmbench/engine/tick.ts` | yes |
| `buildObservation`, `projectAutomationView`, `projectInfrastructureView` | `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts` | yes |
| `postLedgerEntry`, `accountBalanceCents` | `src/farmbench/engine/ledger.ts` | yes |
| `computeNav`, `automationCapitalCents`, `FORCED_LIQUIDATION_HAIRCUTS` | `src/farmbench/engine/scoring.ts` | yes |
| `assertStateInvariants`, `assertLeverageState`, `assertAutomation`, `assertAutomationAndAnimalSeams` | `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts`, `invariants-advanced-systems.ts` | yes |
| `advancePhase` | `src/farmbench/engine/clock.ts` | yes |
| `collectableEggUnits` | `src/farmbench/engine/poultry.ts` | yes |

## Live-caller checks (refuting "test-only")

| Helper | Live callers found | Result |
|---|---|---|
| `automationServiceObservation` | `registry/operations.ts` (`get_automation_status`), `observe-views.ts#projectAutomationView` | live |
| `automationAssetConditionAlerts` | `registry/operations.ts` (`get_automation_status`), `observe-views.ts#buildObservationTail` alert fan-in | live |
| `lowGeneratorReserveAlert` | `registry/operations.ts` (`get_power_status`), `observe-views.ts#buildObservationTail` | live |
| `automationLoadWithinBackup` | `automation.ts#runNightAutomations`, `get_automation_status`, `observe-views.ts` | live (duplicate of `powerAvailable`, EC-F7) |

## Schema / availability checks

| Tool | Registry entries | Phase | Availability predicate | Schema admits handler args |
|---|---|---|---|---|
| `buy_automation` | 1 | `M/A/E` | none | `assetKind`/`kind`/`linkedId` (closed) |
| `set_automation` | 1 | `M/A/E` | none | `ruleType`/`rule_type`/`kind`, `ruleId`, `fieldId`, `herdId`, `assetId`, `triggerPct`, `amount`, `enabled`, `cancel` |
| `service_automation` | 1 | `M/A/E` | none | `assetId` |
| `sell_automation` | 1 | `M/A/E` | none | `assetId` (+ fallback) |
| `get_automation_status` | 1 | `*` | none | `action` |
| `report_grid_outage` | 1 | `*` | none | `days` (required, 1..30), `cause`, `extend` |
| `get_power_status` | 1 | `*` | none | `generatedKwh` (number ≥0) |

## lat.md references checked

`scheduler.md` (Standing night automations, Capital automation), `land-water.md` (Farm utilities/infrastructure power), `weather.md`, `community-welfare.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`. All exist. One doc drift found: `providers.md:100` (EC-F5).

## Committed artifacts referenced (not re-run)

- `tests/unit/automation-fixes-rules.test.ts` (scale gate, duplicate purchase, rule gating)
- `tests/unit/engine/automation-effects-model.test.ts` (contaminated egg lot / disposal)
- `tests/unit/engine/effect-completeness.test.ts` (every asset kind effect)
- `tests/unit/engine/enh-slice-27.test.ts`, `enh-slice-27b.test.ts` (egg collector slices)

## Summary

- All cited symbols and files resolve in current source.
- No zero-caller automation helper found among the named set (the three suspected test-only helpers are live).
- Runtime dispatcher path: not re-probed.
- Overall verdict: **Partially functional** (technical support fully traced; economic viability negative in a 365-day season).

---

## Post-remediation verification

Executed 2026-12-30 against the remediated tree. Commands were scoped to the
touched files; no full test suite, golden regeneration or reference-year sweep
was run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/egg-collector-readiness.test.ts` | 10 pass, 0 fail (EC-F1..EC-F7 regression coverage) |
| `bun test tests/unit/egg-sales-readiness-v2.test.ts tests/unit/midfixes-cross-schema.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-27.test.ts tests/unit/engine/enh-slice-27b.test.ts` | 16 pass, 1 pre-existing fail (F78 drainage regime fixture, unrelated) |
| `bun test tests/unit/engine/automation-effects-model.test.ts tests/unit/automation-fixes-rules.test.ts` | 15 pass, 1 pre-existing fail (F8 fixture cash/finance mismatch, unrelated) |
| `bun test tests/unit/engine/automation-maintenance.test.ts tests/unit/engine/auto-feeder-readiness.test.ts` | 18 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts` | 31 pass, 1 pre-existing fail (LH-05 spent-hen salvage price, unrelated) |
| `bunx biome check <10 touched files>` | 0 errors, 9 pre-existing `noShadow`/optional-chain warnings |
| scoped `tsc --noEmit` over the 5 touched engine files | exit 2 with only pre-existing repo errors (e.g. `automation.ts:375` `headCount`); no error in any line changed by this work |
| scoped `tsc --noEmit` over `operations.ts` + `registry-livestock.ts` (and the full touched-file set) | timed out (>150 s / >240 s) and was killed — environment-limited, as for the whole-repo `bun run types` |
| `bun test tests/unit/entity-ids.test.ts tests/unit/automation-fixes-effects.test.ts` | 16 pass, 0 fail |

### Post-remediation evidence

- EC-F1: 365 `useAutomationAsset` nights reach condition 0 and price one
  `annualMaintenanceCents` (200,000¢) repair; a bound Night posts
  `Automation annual maintenance` (200,000¢) and `Automation labour upkeep`
  (900¢) and `get_automation_status.labour`/`service` match the profile.
- EC-F2: advisory `enablingTool` is `buy_automation` with no asset,
  `service_automation` when worn out and `set_automation` when two assets share
  the rule kind; `noticeEnablingTool('AUTOMATION_RULE_ADVISORY')` is
  `set_automation`.
- EC-F3: an automated egg lot stamps `B` for a 76%-shell flock, `A` for healthy
  confinement and `free-range A` for range housing, matching manual `collect`.
- EC-F4: `buy_automation` success data returns `assetId: 'AUTO-ASSET-1'` and
  `set_automation` with it succeeds; a different rule kind is refused with
  `VALIDATION_ERROR.ruleKind`.
- EC-F5: `noticeEnablingTool('AUTOMATION_ASSET_WORN_OUT')` is
  `service_automation`; `lat.md/providers.md:100` and the stale test agree.
- EC-F6: an unbound collector posts no labour upkeep while still posting the
  documented annual maintenance; `get_automation_status.maintenance.basis` is
  `installed_asset_annual`.
- EC-F7: `automationLoadWithinBackup` equals `powerAvailable`, while
  `automationBackupCoversLoad` stays the distinct capacity read; an outage with
  load > generator kW yields `power_unavailable`.

### Final summary

- Findings implemented and verified: 7 of 7 (EC-F1..EC-F7).
- Final verdict: **Implemented and verified**; economically still not viable
  in one 365-day season at current pricing (modeled, not a defect).

