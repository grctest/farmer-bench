# Verification — fence (fence infrastructure asset)

## What was verified

Every material claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a published constant, catalog row or checked-in artifact), **runtime-probed** (an executed run), or **historical** (an earlier audit/changelog statement). This is a source-only audit: no `bun test`, no full check chain, no live model provider, and **no fixed-seed dispatcher probe**. No runtime success is claimed anywhere.

## Persona, seed, ruleset, opening, horizon

- **Persona:** AI agent responsible for one boundary/livestock fence over a full season.
- **Fixed seed:** `fence-audit-140` — recorded for the persona label only. No draw was executed; all risk/draw statements are arithmetic over the seeded `machinery` stream as read from source.
- **Ruleset:** `standard`. **Opening:** `standard` (`state/opening-scenarios.ts#CANONICAL_OPENING_ID`, empty seed). **Horizon:** 365 days / 1,460 ticks / four phases per day.
- Fixed-seed runtime probing was explicitly not authorised and is forbidden by the operator; runtime behaviour is **not re-probed**.

## Source and corpus inspected

**Design corpus (read once, non-test Markdown directly under `lat.md/`, plus root docs):** `lat.md/land-water.md` (Drainage, Farm utilities, Farm security, Parcels and ownership), `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/environmental-systems.md`, `lat.md/machinery-labor.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/`, `deferred/` and `core_plans/` were not used to establish current status (a `core_plans` search only corroborated a finding class already derived from `src/`).

**Pack-specific source (all source-verified):**

- `src/farmbench/engine/infrastructure-assets.ts` — `INFRASTRUCTURE_ASSET_KINDS`, `addInfrastructureAsset`, `assertInfrastructureState`, `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `failedInfrastructureKinds`, `infrastructureBlocksField`, `failedStorageSpoilageFactor`, `structureProvidesService`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `failedAssetStamp`, `withoutNoticeStamps`, `MAX_INFRASTRUCTURE_ASSETS`, `CONSTRUCT_CONDITION_GAIN_PCT`, storm/flood damage caps.
- `src/farmbench/engine/infrastructure-service.ts` — `INSPECTION_DUE_DAY.fence = 140`, `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `infrastructureOverdueDays`, `infrastructureKindFactor`, `fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`, `infrastructureFieldGate`, `infrastructureAssetNavCents`.
- `src/farmbench/tools/registry/infrastructure.ts` — all five infrastructure entries (register/inspect/repair/status/flood protection) plus drainage/burst/generator entries.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` — `construct_infrastructure` effect with `assetId`.
- `src/farmbench/engine/automation.ts#runNightAutomations`, `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (Night caller and field pause), `src/farmbench/engine/events.ts` (storm/flood wiring).
- `src/farmbench/engine/farm-security.ts#theftExposureFactor/#theftDeterrenceFactor/#THEFT_UPLIFT_BY_ASSET`, `src/farmbench/engine/finance/transfers-night.ts#theftNight`.
- `src/farmbench/engine/housing.ts#pastureAssignmentGate`, `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (scope checks).
- `src/farmbench/engine/observe.ts#buildObservation/#AssetWatchView`, `src/farmbench/engine/observe-views.ts#projectAssetWatch`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`.
- `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `src/farmbench/engine/market-system.ts#failedStorageSpoilageFactor` consumer.
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/#TOOL_BY_NAME/#providerVisibleTools/#exportToolSchemas/#availableToolsForState`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor/#COMMON_TOOL_ARG_KEYS`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`.
- `src/farmbench/engine/power-system.ts` — `powerAvailable`, `generatorUsable`, `derivePowerAvailabilityFactor`, `applyPowerAvailabilityBucket`, `advancePowerNight` (scope guardrail only; no fence consumer credited).

Whole-source searches used to prove negatives: `infrastructureServiceFactor` (no reader of `field.infrastructureServiceFactor`), `INFRASTRUCTURE_FAILED`/`lastFailureNoticeYearIndex` (single stamp writer, limited clearers), `failedInfrastructureKinds`/`infrastructureBlocksField` (live consumers), `advanceInfrastructureNight`/`applyStructureWeatherDamage` (single live callers each).

## Probes

None. No fixed-seed dispatcher probe was authorized; every dynamic path is marked **not re-probed** and runtime success is never inferred from committed artifacts or from this source audit. Source-derived arithmetic can establish wiring and impossibility, not that a seeded dispatch succeeds.

## Limits

- Source inspection proves registration, schemas, handlers, engine arithmetic, callers, notices and NAV wiring; it cannot prove a seeded dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults.
- Economic conclusions are arithmetic on published constants (100,000c registration, 15,000c repair, 10-point construct gain, 15-point failure loss, 140-day due, 40/15% damage caps, 0.25 spoilage step); no entity-level profitability is claimed.
- The power-availability bucket is opt-in (`runConfig.enablePowerAvailabilityBucket`) and has no fence consumer, so it was not credited. Barn/storage spoilage and lien-blocked structure sales are out of fence scope.
- `AssetWatchView` and `get_infrastructure_status` disagree on field detail (FN-OBSERVATION-FIELD-PARITY); this is a source-verified observation gap, not a runtime measurement.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, schemas, handlers, engine mutations, Night/tick callers, notices, invariants, NAV pricer |
| committed-artifact | published constants (140 days, 100,000c, 10/15 points, 40/15/10% caps, 0.25 spoilage, `THEFT_UPLIFT_BY_ASSET.fence`) |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs and changelog statements in the resolved-since-prior-audit cross-check only |

## Resolved since prior audit

Cross-references to the prompt's "Current implementation notes (post-remediation)" are checked against current source in the [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit-cross-check-against-current-source) section: storm `assetIds` wiring, `construct_infrastructure` binding, flood-id admission, due-notice suppression, NAV-pricer delegation, `conditionPct:100` registration, scheduler field-block detail, `notice.enablingTool` honoured, and live theft uplift are each confirmed resolved; the "general field derate" claim is resolved only as a write, not as an effect (FN-GENERAL-DERATE-DEAD). The prior pack's single Low finding is re-issued after re-verification (FN-OBSERVATION-FIELD-PARITY).
