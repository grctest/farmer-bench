# Verification — gate (gate infrastructure asset)

Audit date 2026-12-18. Persona seed `gate-audit-140`, ruleset `standard`, opening `standard` (`CANONICAL_OPENING_ID`), horizon 365 days / 1,460 ticks. The seed is a recording of scope only.

## Evidence classes

Every material claim in this pack is labelled:

| Class | Used for |
|---|---|
| **source-verified** | Current `src/` registry entries, handlers, engine mutations, constants, formulas, callers, notices, NAV pricer and invariants. All stage conclusions and all five findings. |
| **committed-artifact** | `docs/reference/tools/*.json` tool-schema shards, `src/farmbench/tools/input-schema-fallbacks.json`, `ux_playwright/specs/plan-prompt/infra-0*.e2e.ts` comments — dated evidence only, not proof of today's dispatch. |
| **runtime-probed** | Nothing. No dispatcher probe, no `bun test`, no full check chain, no live model provider. |
| **historical** | The prior gate pack and its `GT-STATUS-FIELD-PARITY` ID; `CHANGELOG.md` remediation notes. |

## What was verified

- The full gate loop — registration → 140-day inspection → Night failure → pasture/work gating → construct/repair → storm/flood damage → observation → NAV write-down → recovery — was walked from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, the handler, the engine mutation, the scheduler/Night caller, observation and ledger/scoring, to `assertStateInvariants`.
- Every named helper from the prompt was located and its callers checked: `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureDueDay`, `addInfrastructureAsset`, `assertInfrastructureState`, `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `applyStructureConstruction`, `applyInfrastructureConstruction`, `infrastructureBlocksField`, `failedInfrastructureKinds`, `failedInfrastructureCount`, `structureProvidesService`, `failedStorageSpoilageFactor`, `barnCapacityLossHead`, `applyStructureWeatherDamage`, `powerAvailable`, `generatorUsable`, `advancePowerNight`, `theftDeterrenceFactor`, `theftExposureFactor`, `runTick`, `buildObservation`, `computeNav`, `assertStateInvariants`.
- Callers of `fieldInfrastructureServiceFactor` and `field.infrastructureServiceFactor` were searched exhaustively: writer present, settlement reader absent (GT-02). The sibling drainage `assetServiceFactor` has a live reader in tile drainage and was not credited to the gate.

## Sources and corpus inspected

Design docs read first: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with focus on `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-model.md`, `invariants.md`, `simulation.md`; plus root `README.md` and `CHANGELOG.md`. `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` were treated as the current implementation map. `plans/` and `deferred/` were not consulted for status.

Pack-specific source:

- `src/farmbench/engine/infrastructure-assets.ts` — inventory, registration, inspection, repair, construction, failure gates, storm/flood damage, Night pass, invariant.
- `src/farmbench/engine/infrastructure-service.ts` — due day, cost, overdue clock, service factors, `fieldInfrastructureServiceFactor`, `infrastructureFieldGate`, `infrastructureAssetNavCents`.
- `src/farmbench/tools/registry/infrastructure.ts` — all infrastructure tool entries and handlers.
- `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/engine/crop-operations.ts` — `construct_infrastructure` booking and completion.
- `src/farmbench/engine/events.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/tick.ts` — damage and Night wiring.
- `src/farmbench/engine/housing.ts`, `src/farmbench/tools/registry/housing.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/leases.ts`, `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — field/work gating.
- `src/farmbench/engine/farm-security.ts`, `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/power-system.ts` — security and power seams.
- `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/scoring-nav-helpers.ts`, `src/farmbench/engine/state/nav.ts`, `src/farmbench/engine/state/invariants.ts` — NAV and invariants.
- `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/enabling-tool-integrity.ts` — observation and alerts.
- `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts` — registry, schema and dispatch guards.
- `src/farmbench/tools/tool-codes.ts`, `src/farmbench/engine/state/opening-scenarios.ts`, committed tool-schema shards and the two infra UX spec comments cited in GT-02.

## Resolved since prior audit

The current implementation notes were cross-checked against today's source; these are **resolved**, not re-reported as open:

- `src/farmbench/engine/events.ts` passes `assetIds` (all infrastructure assets, gate included) to storm damage and wires `STRUCTURE_DAMAGE_EVENT_IDS` — verified lines 1177–1195.
- Construct work orders are `construct_infrastructure` keyed by `assetId` with binding validated in `src/farmbench/tools/registry/infrastructure.ts` — verified lines 316–353 and `registry-work-orders.ts` 843–869. (The *completion* gap GT-01 is a new, distinct finding.)
- `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` — verified lines 877–946.
- `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` suppress repeat notices; repair clears both — verified in `advanceInfrastructureNight`, `withoutNoticeStamps`, `repairInfrastructureAsset`.
- `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` delegates to `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` — verified lines 336–342.
- Registration records `conditionPct: 100`, closing the cash/NAV asymmetry — verified at `registry/infrastructure.ts` line 225 and `addInfrastructureAsset`.
- The failed-asset field block names ids/kinds with `repair_infrastructure_asset` for drainage assets in `src/farmbench/engine/scheduler/index.ts` and `infrastructure-service.ts#infrastructureFieldGate` — verified lines 965–979. (The gate's pasture block still lacks ids: GT-04.)
- `src/farmbench/engine/observe-views.ts` honours `notice.enablingTool` — verified lines 5184–5197.
- `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` persists a general field derate — verified writer present; its lack of a settlement reader is recorded as GT-02 rather than crediting it.
- Theft consequence is live: `THEFT_UPLIFT_BY_ASSET.gate` and `theftExposureFactor` multiply realized theft loss through `theftNight` — verified; not an open finding (GT-05 concerns only magnitude disclosure).

## Probes

None. No fixed-seed dispatcher probe was authorized and runtime behavior was not re-probed; every dynamic path is therefore described from static file/symbol evidence only. No tests, check chain, CI job or live model provider were invoked.

## Limits

- Source inspection proves registration, wiring, arithmetic and guards; it cannot prove that a seeded dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults.
- Economic conclusions are arithmetic on published catalog/engine constants (100,000c registration, 15,000c repair, 0c direct inspection), not a profitable seed. No fixed-seed entity-level evidence exists, so stage 11 is Not verifiable and reference profitability is not credited.
- Committed artifacts (`docs/reference/tools/*.json`, `input-schema-fallbacks.json`, UX spec comments) are dated evidence; they were used only as corroboration, never as proof of current behavior.
- Stage verdicts classify *technical support* separately from *economic viability*; neither is inferred from the other.

Back to the [pack index](README.md).
