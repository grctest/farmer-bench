# Verification — `lane`

Re-derived 2026-12-29 against the current `src/` and `lat.md/` trees. **No dispatcher probe was run** (no operator authorization); every result here is `source-verified` or source-derived arithmetic. `runtime-probed`: none.

## 1. Named source anchors

| Anchor | File | Symbol | Exported | Callers/exports resolve |
|---|---|---|---|---|
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | yes (registry, invariants, watch) |
| `#infrastructureDueDay` | yes | yes | yes | yes (registry → `addInfrastructureAsset`) |
| `#addInfrastructureAsset` | yes | yes | yes | yes (registry, bin build) |
| `#assertInfrastructureState` | yes | yes | yes | yes (`state/invariants.ts` line 226) |
| `#inspectInfrastructureAsset` | yes | yes | yes | yes (registry) |
| `#advanceInfrastructureNight` | yes | yes | yes | yes (`automation.ts` line 574) |
| `#repairInfrastructureAsset` | yes | yes | yes | yes (registry) |
| `#clearLinkedStorageFailure` | yes | yes | yes | yes (`registry/machinery-repair.ts` `repair_structure` path, line 639) |
| `#applyStructureConstruction` | yes | yes | yes | yes (`crop-operations.ts` completion) |
| `#applyInfrastructureConstruction` | yes | yes | yes | yes (registry claim branch) |
| `#infrastructureBlocksField` | yes | yes | yes | yes (scheduler lines 987/1265/1835/1913) |
| `#failedInfrastructureKinds` | yes | yes | yes | yes (`housing.ts`, `field-work-irrigation-gates.ts`) |
| `#failedInfrastructureCount` | yes | yes | yes | yes (spoilage helper) |
| `#structureProvidesService` | yes | yes | yes | yes (`registry/housing.ts`, `registry/machinery-logistics.ts`) |
| `#failedStorageSpoilageFactor` | yes | yes | yes | yes (`market-system.ts`, `crop-quality.ts`, `registry/storage.ts`) |
| `#barnCapacityLossHead` | yes | yes | yes | yes (`registry/housing.ts`) |
| `#applyStructureWeatherDamage` | yes | yes | yes | yes (`events.ts` line 1189) |
| `#applyFloodAssetExposure` | yes | yes | yes | yes (`events.ts` line 1217) |
| `#protectAssetsFromFlood` | yes | yes | yes | yes (`registry/infrastructure.ts` line 1017) |
| `#STRUCTURE_DAMAGE_EVENT_IDS` | yes | yes | yes | yes (`events.ts` line 1184) |
| `#MAX_STORM_STRUCTURE_DAMAGE_PCT` | yes | yes | yes | yes (storm cap) |
| `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT` | yes | yes | yes | yes (flood cap) |
| `#CONSTRUCT_CONDITION_GAIN_PCT` | yes | yes | yes | yes (work-order effect, construction) |
| `#FAILED_BIN_SPOILAGE_STEP` | yes | yes | yes | yes (`failedStorageSpoilageFactor`) |
| `#MAX_INFRASTRUCTURE_ASSETS` | yes | yes | yes | yes (registry + add) |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureServiceFactor` | yes | yes | yes | yes (registry status) |
| `#infrastructureKindFactor` | yes | yes | yes | yes (watch, status, drainage) |
| `#drainageAssetServiceFactor` | yes | yes | yes | yes (`applyInfrastructureServiceDerates`) |
| `#fieldInfrastructureServiceFactor` | yes | yes | yes | written; **no reader** (LANE-05) |
| `#applyInfrastructureServiceDerates` | yes | yes | yes | yes (all inventory mutations except dispose) |
| `#infrastructureOverdueDays` | yes | yes | yes | yes (status, watch, inspection, Night) |
| `#infrastructureDaysUntilDue` | yes | yes | yes | yes (watch) |
| `#infrastructureFieldGate` | yes | yes | yes | yes (scheduler, status) |
| `#infrastructureFailureCode` | yes | yes | yes | yes (Night notices) |
| `#infrastructureAssetNavCents` | yes | yes | yes | yes (delegates to scoring nav) |
| `#STRUCTURE_FAILED_CONDITION_PCT` | yes | yes | yes | yes (service threshold) |
| `#INFRASTRUCTURE_SERVICE_DERATES` | yes | yes | yes | yes (`infrastructureKindFactor`) |
| `#DRAINAGE_ASSET_KINDS` | yes | yes | yes | yes (gate, drainage) |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | yes (does not read lane) |
| `#generatorUsable` | yes | yes | yes | yes (does not read lane) |
| `#advancePowerNight` | yes | yes | yes | yes (Night) |
| `#derivePowerAvailabilityFactor` | yes | yes | yes | consumer confirmed (`applyPowerAvailabilityBucket` in opt-in `enablePowerAvailabilityBucket` path) |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | yes | yes (theft night; does not read lane) |
| `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` | yes | yes | yes | yes (TOOL_REGISTRY) |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | yes |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | yes |

## 2. Source files cited

`src/farmbench/engine/infrastructure-assets.ts`, `infrastructure-service.ts`, `events.ts`, `automation.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `scoring-nav-helpers.ts`, `state/invariants.ts`, `scheduler/index.ts`, `tile-drainage.ts`, `housing.ts`, `power-system.ts`, `farm-security.ts`, `crop-operations.ts`, `crop-quality.ts`, `market-system.ts`, `tools/registry/infrastructure.ts`, `tools/registry/field-work-irrigation-gates.ts`, `tools/registry-work-orders.ts`, `tools/registry/housing.ts`, `tools/registry/storage.ts`, `tools/registry/structures.ts`. All present.

## 3. `lat.md` docs read and referenced

Read all non-test top-level docs required by the prompt: `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-model.md`, `invariants.md`, `simulation.md`, plus `README.md` and `CHANGELOG.md`. All exist; no `plans/` or `deferred/` consulted.

## 4. Source-derived arithmetic checks

| Check | Computation | Result |
|---|---|---|
| Due day for a new lane | `infrastructureDueDay('lane')` | 150 |
| Registration basis | `infrastructureRegistrationCostCents('lane')` | 100,000c |
| Repair cost | `max(1, round(100_000 × 0.15))` | 15,000c |
| Year-0 inspection risk, condition 100, not overdue | `min(0.95, 0×0.3 + 0×0.002)` | 0.0 → an inspection cannot fail (LANE-02) |
| Year-1 overdue after a year-0 inspection (day 150) | `(1−0)×365 + 150 − 150` | 365 → Night risk 0.73 (LANE-01) |
| Failed-lane NAV | `round(100_000 × 85/100) − 15_000` | 70,000c |
| Storm cap at severity 1 | `round(min(40, 1×40))` | 40% |
| Flood cap at severity 1 | `round(min(15, 1×15))` | 15% |
| Failed drainage factor | `INFRASTRUCTURE_SERVICE_DERATES.lane` | 0.75 |

## 5. Provider schema check (`exportToolSchemas()`, read-only one-off Bun evaluation)

| Tool | Exported provider properties | Note |
|---|---|---|
| `register_infrastructure_asset` | ~300-key generated vocabulary (`asset_id`, `kind`, `fieldId`, `conditionPct`, `dueDay`, `repairCostCents`, …) | LANE-13 |
| `inspect_infrastructure_asset` | `asset_id`, `dry_run` | fine (alias-expanded validation admits `assetId`) |
| `repair_infrastructure_asset` | `work_order_id`, `order_id`, `asset_id`, `dry_run` | fine |
| `get_infrastructure_status` | `days`, `fromDay`, `inventoryLotId`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`, `dry_run` | fine |
| `protect_flood_assets` | `payForSandbags`, `asset_id`, `dry_run` | fine |
| `get_drainage_status` | `days`, `field_id`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`, `dry_run` | fine |
| `dispose_infrastructure_asset` | `assetId`, `dry_run` | fine |

Phase gating: `register/inspect/repair/dispose` are `M/A/E`; `get_infrastructure_status` is `*`; all are `isAgentAdmitted` (no placeholder, no `available`/`prerequisite` gate).

## 6. What is not verified

- No fixed-seed dispatcher run (`seed`, `ruleset`, opening scenario, 365-day horizon) was executed; post-remediation runtime behaviour is not claimed.
- Committed test/snapshot artifacts were read as `committed-artifact` context only; they were not re-run (`bun test` prohibited).
- The economic verdict is source-derived, not measured.

## 7. Implementation verification (post-fix)

Re-verified after implementing every finding. Exact commands and results:

| Command | Result |
|---|---|
| `bun test tests/unit/lane-entity-readiness.test.ts` | 19 pass, 0 fail (initial); then 20 pass, 0 fail after the LANE-04 negative test was added |
| `bun test tests/unit/lane-entity-readiness.test.ts tests/unit/ditch-entity-readiness.test.ts` | 42 pass, 0 fail |
| `bun test tests/unit/culvert-entity-readiness.test.ts tests/unit/field-entrance-entity-readiness.test.ts tests/unit/fence-entity-readiness.test.ts tests/unit/gate-entity-readiness.test.ts` | 77 pass, 0 fail |
| `bun test tests/unit/tools/infrastructure-registration.test.ts tests/unit/engine/enh-asset-watch-list.test.ts tests/unit/ditch-entity-readiness.test.ts` | 36 pass, 1 fail — the unrelated pre-existing `automation desk slice > publishes one row per installed asset with load, labour and rule state` (`labour.assetCount` 0 vs 1) |
| `bun test tests/unit/tool-schema-parity.test.ts` | 6 pass, 1 fail — unrelated pre-existing `sell_spot.basis_cents_per_bu` |
| `bunx biome check src/farmbench/tools/registry/infrastructure.ts src/farmbench/engine/observe-views.ts src/farmbench/engine/infrastructure-assets.ts tests/unit/lane-entity-readiness.test.ts tests/unit/engine/enh-asset-watch-list.test.ts` | 0 errors (19 pre-existing warnings) |
| `lat check sections -- lat.md/tests` | only pre-existing over-length paragraph errors (none on `lane-entity-readiness`) |
| `lat check code-refs -- lat.md/tests` | pre-existing catalog code-ref errors only; `lane-entity-readiness` reference resolves |

Files changed in this pass:

- `src/farmbench/tools/registry/infrastructure.ts` — hand-written `register_infrastructure_asset` `inputSchema` (LANE-13); worn-lane `enablingTool` (LANE-11)
- `src/farmbench/engine/observe-views.ts` — worn-lane `enablingTool` (LANE-11); `lane` asset-watch `affects` includes `drainage` (LANE-15)
- `src/farmbench/engine/infrastructure-assets.ts` — `lastWearYearIndex`/`lastWearDay` idempotency stamp + invariant (LANE-02)
- `src/farmbench/engine/scheduler/index.ts` — `orderBlockedByInfrastructure` only exempts the bound construct asset; a different failed asset still pauses (LANE-04)
- `tests/unit/lane-entity-readiness.test.ts` — new 20-test regression suite (LANE-01…16)
- `tests/unit/engine/enh-asset-watch-list.test.ts` — updated lane affects expectation to `['field_access', 'drainage']`
- `lat.md/tests/unit-entity-readiness.md` — added `lane-entity-readiness` test spec section

No golden/reference artifacts were regenerated. The monthly wear stamp and the 1.05 service uplift change canonical state on runs that pass a 30-day Night boundary; those goldens would need regeneration by the release process if they are checked downstream.
