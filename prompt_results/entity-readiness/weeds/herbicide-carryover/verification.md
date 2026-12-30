# Verification

Source-first verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run. No source, test, catalog, config or `lat.md/` file was modified.

## Method

1. Read all non-test Markdown files directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`, focusing on `crops.md`, `compliance-trade.md`, `precision-agronomy.md`, `enterprise-economics.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`.
2. Re-derived every stage from current source starting at `TOOL_REGISTRY`, then `providerVisibleTools` / `exportToolSchemas`, `availableToolsForState`, `validateToolArgs` / `normalizeToolArgKeys` and `invokeTool`, following handler → engine mutation → scheduler/tick → observation → ledger/scoring → invariants.
3. Searched all callers of the named helpers (`decayHerbicideCarryover`, `carryoverPlantBackMet`, `weedToolDecision`, `WEED_TOOL_ECONOMICS`, `weedPassChargeCents`, `soilMemoryYieldFactor`, `assertFieldChemicalState`).
4. Used source-derived arithmetic only for bounds/magnitudes (decay curve and yield-drag percentages); no source arithmetic is used to claim a dispatcher path succeeds.

## Fixed-seed audit configuration (recorded, not executed)

| Item | Value |
| --- | --- |
| Seed | `herbicide-carryover-audit-2026` |
| Ruleset | `realism_v1` |
| Opening scenario | `buildStartingState(catalog)` — `F-001`, 40 ac, 2 zones, cash 10,000,000 ¢, no weeder/hoe/sprayer in starting fleet |
| Horizon | 365 days / 1,460 ticks, 4 phases per day |
| Runtime probe | **None** — operator authorization for a public-dispatcher probe was not provided |

## Source anchors checked

| Anchor | File present | Symbol present | Exported | Used beyond declaration |
| --- | --- | --- | --- | --- |
| `src/farmbench/engine/soil.ts#decayHerbicideCarryover` | yes | yes | yes | yes — `agronomy.ts:1525`, `observe-alerts.ts:4688` |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet` | yes | yes | yes | yes — `field-work.ts:308` |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` | yes | yes | yes | yes — `field-work.ts:285`, `observe-alerts.ts:4715` |
| `src/farmbench/engine/application-constraints.ts#weedToolDecision` | yes | yes | yes | yes — `crop-operations.ts:1728`, `spatial-nutrients-spray-health.ts:765` |
| `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` | yes | yes | yes | yes — `weedToolEconomics`, `weedLadderCostOrdering` |
| `src/farmbench/engine/application-constraints.ts#weedPassChargeCents` | yes | yes | yes | yes — `agronomy.ts:851` |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | yes — tick assembly |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | yes — dispatcher/runner |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | yes — runner observation |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | yes — `runTick` |
| `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` | yes | yes | yes | yes — invariant hub (`:191`) |
| `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` | yes | yes | yes | yes — `observe.ts:6153` |
| `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` | yes | yes | yes | yes — `observe-views.ts:7639` |
| `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` | yes | yes | yes | yes — `agronomy.ts:1869`, `crop-completion.ts` |
| `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` | yes | yes | yes | yes — scheduler zone fan-out and zone-scoped completion (`spray` branch has no carryover write, HC-01) |

## Source files cited

`src/farmbench/engine/agronomy.ts`, `agronomy-charges.ts`, `application-constraints.ts`, `catalog/loader.ts`, `catalog/data/equipment.json`, `catalog/data/products/crop_protection.json`, `clock.ts`, `crop-completion.ts`, `crop-operations.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `scenario.ts`, `soil.ts`, `spatial-nutrients-spray-health.ts`, `state/field-state.ts`, `state/invariants.ts`, `tick.ts`, `yield.ts`; `src/farmbench/tools/registry.ts`, `registry-types.ts`, `input-schema-fallbacks.json`, `registry/field-work.ts`, `registry/observability.ts`, `registry/scheduler.ts`, `registry/housing.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`, `work-order-label-checks.ts`, `work-order-planning.ts`; `src/farmbench/runner/dispatcher.ts`, `tool-validation.ts`.

## lat.md references read

`lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — all present and consistent with the source symbols used.

## Commands used

Read-only inspection only: `rg`, `sed`, `awk`, `cat`, `ls`, and small `python3` JSON parses of catalog files. No `bun test`, no full check chain, no live model provider, no dispatcher invocation, no file deletion.

## Non-claims / limits

- Every claim is `source-verified`; none is `runtime-probed`. The report does not assert that any dispatch path succeeds at runtime.
- Source arithmetic (decay curve, yield-drag percentages, per-acre cost reconciliation) proves only magnitude and bounds, not realized settlement.
- This audit reports `Partially functional`; it does not assign entity profitability.
- Prior reports were not used to establish current status; the existing report files were overwritten in place, with no `prior/` or `probes/` directories present to touch.

