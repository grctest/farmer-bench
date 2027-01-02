# Verification

Static source re-verification on 2026-12-29 against the current `src/` and
`lat.md/` tree. No runtime probe, no `bun test`, no full check chain and no live
model provider were run.

## What was done

- Read the non-test `lat.md/` design docs for land/water, scoring, finance
  Night, environmental systems, machinery/labor, state model, invariants,
  simulation, tool catalog/plumbing/tools, plus root `README.md` and
  `CHANGELOG.md` (relevant sections).
- Traced the public tool surface from `TOOL_REGISTRY` through
  `providerVisibleTools` / `exportToolSchemas`, `availableToolsForState`,
  `validateToolArgs` / `normalizeToolArgKeys` and `invokeTool`, then the handler
  → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
- Counted identifier occurrences across `src/` to distinguish live callers from
  declaration-only helpers (e.g. `fieldInfrastructureServiceFactor` occurs
  twice: declaration + its own writer call only).
- Ran only read-only `rg`/`sed`/`cat` inspection commands. Nothing under
  `prior/` or `probes/` exists in this folder and nothing was touched.

## What was not done

- No fixed-seed public-dispatcher probe was authorised, so every runtime
  statement below is `source-verified` arithmetic, not observed execution.
- No source, test, catalog, config or `lat.md/` file was modified.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | 8 |
| `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#clearLinkedStorageFailure` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | 11 |
| `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 (declaration + own writer only) |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` | yes | yes | yes | 14 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` | yes | yes | yes | 6 |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | 42 |
| `src/farmbench/engine/power-system.ts#generatorUsable` | yes | yes | yes | 5 |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 17 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 42 |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | 6 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |

## Source files cited

- `src/farmbench/engine/infrastructure-assets.ts` — present (3601 lines)
- `src/farmbench/engine/infrastructure-service.ts` — present (362 lines)
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/power-system.ts` — present
- `src/farmbench/engine/farm-security.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present (1308 lines)
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — present
- `src/farmbench/engine/tile-drainage.ts` — present
- `src/farmbench/engine/finance/structure-wear-night.ts` — present
- `src/farmbench/engine/housing.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/simulation.md` | yes |
| `README.md` / `CHANGELOG.md` | yes |

## Committed artifacts read (not re-executed)

- `tests/unit/final-assets-infrastructure.test.ts`
- `tests/unit/asset-fixes-infrastructure.test.ts`
- `tests/unit/r45-agent3-due-date.test.ts`
- `tests/unit/runner/remaining-tasks.test.ts`
- `tests/unit/crossfixes-scoring-scheduler.test.ts`
- `tests/infrastructure-observation.test.ts`

## Summary

- Source anchors checked: 28; missing: 0
- Zero-caller anchors: 1 (`fieldInfrastructureServiceFactor` — only its own
  writer calls it; recorded as CULVERT-05)
- `lat.md` references unresolved: 0
- Runtime probes run: 0
- Findings recorded: 14 (2 High, 6 Medium, 6 Low)

---

# Implementation verification (2027-01-01)

All commands were run from `/workspace/farmer-bench` with a timeout; only
targeted single-file test runs and a scoped Biome check were used (no full
suite, no whole-repo type check, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/r45-agent3-due-date.test.ts tests/unit/asset-fixes-infrastructure.test.ts` | 10 pass, 0 fail (after updating the two stale due-date expectations and F-03) |
| `bun test tests/unit/culvert-entity-readiness.test.ts` | 14 pass, 0 fail (new regression file covering CULVERT-01..12) |
| `bun test tests/infrastructure-observation.test.ts` | 5 pass, 0 fail (row shape now includes overdueDays/repairCostCents/enablingTool) |
| `bun test tests/unit/runner/remaining-tasks.test.ts -t "registers, inspects and repairs a culvert"` | 1 pass, 0 fail (CULVERT-14: registration 100, repair path) |
| `bunx biome check <touched files>` | clean on every file touched by this pass (import order and formatting fixed) |
| `bun test tests/unit/final-assets-infrastructure.test.ts` | blocked: another worker's in-flight `src/farmbench/engine/water-rights.ts` throws `ReferenceError: Cannot access 'FROST_CROP_HARDINESS_C' before initialization` at import time (not caused by this pass) |
| `bun test tests/unit/engine/enh-slice-14.test.ts` | 14 pass, 2 fail: both failures are pre-existing in other workers' scope (pasture gate narrowed to fence/gate; generator restore) |

## Files changed in this implementation

- `src/farmbench/engine/infrastructure-service.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `tests/unit/culvert-entity-readiness.test.ts` (new)
- `tests/unit/r45-agent3-due-date.test.ts`
- `tests/unit/asset-fixes-infrastructure.test.ts`
- `tests/unit/runner/remaining-tasks.test.ts`
- `tests/infrastructure-observation.test.ts`

## Not run (by instruction)

- Full `bun test`, `bun run types`, golden/reference regeneration
  (`bun run golden:update`, `bun run reference:year`, `bun run api:manifest`).
- Live model provider or a fixed-seed 365-day dispatcher probe. Runtime
  behavior is verified by unit-level engine/tool tests, not a seeded year run.
