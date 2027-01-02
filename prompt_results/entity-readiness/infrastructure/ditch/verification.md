# Verification

Static re-derivation on 2026-12-29 against the current `src/` and `lat.md/` tree.

## What was run

| Check | Result |
|---|---|
| Design docs read | `lat.md/land-water.md` (Drainage / Farm utilities / Farm security / Parcels), `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/environmental-systems.md`, `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `README.md`, `CHANGELOG.md` |
| Source files read | `engine/infrastructure-assets.ts`, `engine/infrastructure-service.ts`, `engine/scoring-nav-helpers.ts`, `engine/scoring.ts` (NAV sums), `engine/tick.ts`, `engine/automation.ts` (Night), `engine/events.ts` (storm/flood), `engine/scheduler/index.ts` (gates), `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/crop-operations.ts` (completion), `engine/housing.ts`, `engine/tile-drainage.ts`, `engine/state/invariants.ts`, `tools/registry/infrastructure.ts`, `tools/registry-work-orders.ts`, `tools/registry/field-work-irrigation-gates.ts`, `tools/registry/housing.ts`, `tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` + `.json` |
| Fixed-seed dispatcher probe | **not run** (no explicit operator authorization) |
| `bun test` / full check chain | **not run** |
| Live model provider | **not run** |
| Runtime-probed claims | **0** |

## Source symbol anchors re-resolved

| Anchor | File | Symbol | Exported | Evidence class |
|---|---|---|---|---|
| `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#addInfrastructureAsset` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#assertInfrastructureState` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#inspectInfrastructureAsset` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#repairInfrastructureAsset` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#clearLinkedStorageFailure` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#applyInfrastructureConstruction` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#failedInfrastructureCount` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#structureProvidesService` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#barnCapacityLossHead` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#applyFloodAssetExposure` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#MAX_FLOOD_EXPOSURE_DAMAGE_PCT` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#infrastructureDueDay` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#infrastructureRegistrationCostCents` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#infrastructureOverdueDays` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#infrastructureDaysUntilDue` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#infrastructureServiceFactor` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#infrastructureKindFactor` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#INFRASTRUCTURE_SERVICE_DERATES` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#DRAINAGE_ASSET_KINDS` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#drainageAssetServiceFactor` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#applyInfrastructureServiceDerates` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#infrastructureFieldGate` | yes | yes | yes | source-verified |
| `engine/infrastructure-service.ts#infrastructureAssetNavCents` | yes | yes | yes | source-verified |
| `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` | yes | yes | yes | source-verified |
| `engine/scoring.ts#computeNav` / `#computeDetailedNav` | yes | yes | yes | source-verified |
| `engine/power-system.ts#powerAvailable` / `#generatorUsable` / `#advancePowerNight` / `#derivePowerAvailabilityFactor` | yes | yes | yes | source-verified |
| `engine/farm-security.ts#theftDeterrenceFactor` / `#theftExposureFactor` | yes | yes | yes | source-verified |
| `engine/tick.ts#runTick` | yes | yes | yes | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | yes | source-verified |
| `engine/observe-views.ts#projectAssetWatch` / `#projectInfrastructureView` | yes | yes | yes | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | source-verified |
| `tools/registry/infrastructure.ts#infrastructureToolEntries` | yes | yes | yes | source-verified |

## Live-caller trace for the named helpers

| Helper | Live caller(s) found | Evidence |
|---|---|---|
| `advanceInfrastructureNight` | `engine/automation.ts#runNightAutomations` (line 574) ← `engine/scheduler/index.ts#createSchedulerSystem` (night phase, ~2326) ← `runTick` | source-verified |
| `infrastructureBlocksField` | `engine/scheduler/index.ts` (order gate ~987, queued gate ~1265, auto-resume ~1835, ~1913) | source-verified |
| `infrastructureFieldGate` | `engine/scheduler/index.ts` (error text), `tools/registry/infrastructure.ts#get_infrastructure_status`, `tools/registry/structures.ts#build_structure` (flower cooler) | source-verified |
| `failedInfrastructureKinds` | `engine/housing.ts#validatePastureAssignment`, `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` | source-verified |
| `failedInfrastructureCount` | `tools/registry/housing.ts` (usable housing), `engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | source-verified |
| `failedInfrastructureCount` / `barnCapacityLossHead` | `tools/registry/housing.ts` (`assign_herd`) | source-verified |
| `failedStorageSpoilageFactor` | `engine/crop-quality.ts` (flower decay), `engine/market-system.ts` (Night shrink), `tools/registry/storage.ts` (entry refusal), `engine/observe-views-slices.ts` | source-verified |
| `applyStructureWeatherDamage` | `engine/events.ts` (lines 1189–1197, `assetIds` of every infrastructure asset) | source-verified |
| `applyFloodAssetExposure` | `engine/events.ts` (line 1217, active flood night with open incident) | source-verified |
| `applyInfrastructureConstruction` | `tools/registry/infrastructure.ts#repair_infrastructure_asset` only (work-order branch) | source-verified |
| `applyStructureConstruction` | `engine/crop-operations.ts#applyFieldOperationCompletion` for `construct_structure` only | source-verified |
| `clearLinkedStorageFailure` | `tools/registry/machinery-repair.ts#repair_structure` | source-verified |
| `applyInfrastructureServiceDerates` | add / inspect / repair / construction / storm / flood / night mutation paths | source-verified |
| `fieldInfrastructureServiceFactor` | **written only; no consumer** | source-verified (DITCH-04) |
| `infrastructureAssetNavValueCents` | `engine/scoring.ts#collectRawSums` (line 877) → both NAV bases | source-verified |
| `derivePowerAvailabilityFactor` | `power-system.ts#applyPowerAvailabilityBucket` (250) → `scoring` environmental quality when the opt-in config is on | source-verified (not credited to ditch) |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` (Drainage, Farm utilities, Farm security, Parcels and ownership) | yes (lines 47–49, 81) |
| `lat.md/scoring.md` (NAV and outcomes, optional buckets) | yes |
| `lat.md/finance-night.md` (Lifecycle and structure wear) | yes — but wear does not cover infrastructure assets |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` | yes (tool-catalog has no infrastructure group; tool-plumbing line 83 names it) |
| `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md` | yes |

## Contradictions found between committed artifacts and current source

- `tests/infrastructure-observation.test.ts` expects `infrastructureView.assets`
  rows without `daysUntilDue`; the current projection always emits it.
- `tests/unit/asset-fixes-infrastructure.test.ts` expects a failed asset NAV of
  `0`; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` subtracts one
  repair-cost step from the condition-scaled basis
  (`tests/unit/crossfixes-scoring-scheduler.test.ts` asserts that current rule).
- These are recorded as DITCH-14 (`committed-artifact` vs `source-verified`).

## Summary

- Evidence classes: `source-verified` throughout; **no** `runtime-probed` claim.
- Entity verdict: **Partially functional**; technical support partial, economic
  viability negative under source-derived arithmetic.
- No source, tests, catalogs, configuration or `lat.md/` files were modified.


---

## Implementation verification (2026-01-01)

Commands actually run in the implementation pass, with the observed result:

| Command | Result |
|---|---|
| `bun test tests/unit/ditch-entity-readiness.test.ts` | **22 pass, 0 fail** (50 expect calls) before the in-flight catalog change noted below |
| `bun test tests/unit/culvert-entity-readiness.test.ts` | **14 pass, 0 fail** (shared infrastructure seams) |
| `bun test tests/infrastructure-observation.test.ts` | **5 pass, 0 fail** |
| `bun test tests/unit/asset-fixes-infrastructure.test.ts tests/infrastructure-observation.test.ts` | one run failed to load the catalog while another worker's in-flight `NITROGEN_INHIBITOR_CENTS_PER_ACRE` register row was missing (unrelated to ditch); re-run after their fix: **5 pass, 0 fail** for `tests/infrastructure-observation.test.ts` |
| `bun test tests/unit/culvert-entity-readiness.test.ts tests/infrastructure-observation.test.ts` | **19 pass, 0 fail** (final re-run) |
| `bunx biome check src/farmbench/tools/registry/infrastructure.ts src/farmbench/engine/infrastructure-assets.ts src/farmbench/engine/infrastructure-service.ts tests/unit/ditch-entity-readiness.test.ts` | 0 errors after `--write` formatting |
| `lat check` | 326 pre-existing diagnostics; the only diagnostic attributable to this pass is the untracked test file's `@lat` mention (`requires a code mention`), because lat scans `git ls-files --stage` and `.git` is read-only here; the new `lat.md/tool-catalog.md#Infrastructure` section is clean |

### Regression test map

`tests/unit/ditch-entity-readiness.test.ts` (new) maps one describe block per
finding: `DITCH-01`, `DITCH-02`, `DITCH-03`, `DITCH-04/05`, `DITCH-06`,
`DITCH-07`, `DITCH-08`, `DITCH-09`, `DITCH-10`, `DITCH-11`, `DITCH-12`,
`DITCH-13`, `DITCH-14` — 22 assertions sets covering both positive and negative
paths for every finding.

### Files changed in this pass

- `src/farmbench/tools/registry/infrastructure.ts` — repair handler reads
  `workOrderId`/`work_order_id`/`orderId`/`order_id`; register, inspect, repair,
  protect and dispose read both `assetId` and `asset_id`; repair schema
  advertises both spellings.
- `src/farmbench/engine/infrastructure-assets.ts` — stray doc comment moved onto
  `infrastructureBlocksField`.
- `src/farmbench/engine/infrastructure-service.ts` — `infrastructureDaysUntilDue`
  returns `0` instead of `-0` on the exact due day.
- `tests/unit/ditch-entity-readiness.test.ts` — new regression suite (22 tests).
- `lat.md/tool-catalog.md` — new `Infrastructure` group section.
- `lat.md/tests/unit-entity-readiness.md` — new `ditch-entity-readiness` spec
  section.

### Environment limitation

`git add -N tests/unit/ditch-entity-readiness.test.ts` fails with
`fatal: Unable to create '/workspace/farmer-bench/.git/index.lock': Read-only
file system`, so the new test file cannot be made visible to lat's
git-tracked-file scan from this sandbox.
