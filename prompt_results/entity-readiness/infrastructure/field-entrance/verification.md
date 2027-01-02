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
- Counted identifier occurrences across `src/` (and the workspace excluding
  `node_modules`) to distinguish live callers from declaration-only helpers
  (e.g. `field.infrastructureServiceFactor` has no reader).
- Checked the published schema artifact
  `docs/reference/tools/operations-3.json` for `register_infrastructure_asset`.
- Ran only read-only `rg`/`sed`/`cat` inspection commands. Nothing under
  `src/`, `tests/`, catalogs, config or `lat.md/` was modified; nothing under
  `prior/` or `probes/` exists in this folder and nothing was touched.

## What was not done

- No fixed-seed public-dispatcher probe was authorised, so every runtime
  statement below is `source-verified` arithmetic, not observed execution.
- No source, test, catalog, config or `lat.md/` file was modified.
- No model provider was called.

## Fixture declared for an authorised follow-up probe

| Field | Value |
|---|---|
| Seed | `field-entrance-audit-2026` |
| Ruleset | default `resolveRunConfig` (no profile overrides) |
| Opening scenario | `buildStartingState(catalog)` plus one `field_entrance` (`id: 'field-entrance-audit'`, `fieldId: 'F-001'`) |
| Horizon | 365 days (yearIndex 0, day 1–365, 4 phases/day, 1460 ticks); second year for due-day persistence |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | includes `field_entrance` |
| `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` | yes | yes | yes | live registration mutation |
| `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` | yes | yes | yes | invariant check, hub line 226 |
| `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` | yes | yes | yes | inspection |
| `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | Night loop |
| `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` | yes | yes | yes | direct repair |
| `src/farmbench/engine/infrastructure-assets.ts#clearLinkedStorageFailure` | yes | yes | yes | linked storage only |
| `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` | yes | yes | yes | construct claim |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes | yes | structure construct |
| `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes | block predicate |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | yes | field-kind list |
| `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | not this kind |
| `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService` | yes | yes | yes | barn/shed |
| `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` | yes | yes | yes | barn only |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | storm |
| `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` | yes | yes | yes | flood |
| `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | yes | yes | flood protection |
| `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS` | yes | yes | yes | 5 event ids |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` | yes | yes | yes | 180 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents` | yes | yes | yes | 100,000c |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` | yes | yes | yes | FE-01 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDaysUntilDue` | yes | yes | yes | FE-01 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureServiceFactor` | yes | yes | yes | live |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureKindFactor` | yes | yes | yes | floor 0.8 |
| `src/farmbench/engine/infrastructure-service.ts#drainageAssetServiceFactor` | yes | yes | yes | live for tiled fields |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | write-only (FE-05) |
| `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` | yes | yes | yes | writer |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` | yes | yes | yes | gate |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureFailureCode` | yes | yes | yes | `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` | yes | yes | yes | delegates to NAV pricer |
| `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes | yes | reads `assetServiceFactor` |
| `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` | yes | yes | yes | structures only (FE-04) |
| `src/farmbench/engine/housing.ts#validatePastureAssignment` | yes | yes | yes | uses failed kinds |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | ignores construct_infrastructure (FE-03) |
| `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | yes | yes | yes | construct binding |
| `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` | yes | yes | yes | 7 infrastructure tools |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | block gates |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | yes | calls `advanceInfrastructureNight` |
| `src/farmbench/engine/events.ts#STRUCTURE_DAMAGE_EVENT_IDS` consumer | yes | yes | n/a | passes `assetIds` |
| `src/farmbench/engine/observe-views.ts#projectAssetWatch` | yes | yes | yes | live observation |
| `src/farmbench/engine/observe-views.ts#projectInfrastructureView` | yes | yes | no (internal) | called by observation |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | includes infrastructure view |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | NAV aggregation |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | NAV detail |
| `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` | yes | yes | yes | single pricer |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | infrastructure domain |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | tick choke point |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | not this asset |
| `src/farmbench/engine/power-system.ts#generatorUsable` | yes | yes | yes | not this asset |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes | not this asset |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | yes | not this asset |

## Source files cited

- `src/farmbench/engine/infrastructure-assets.ts` — present (3601 lines)
- `src/farmbench/engine/infrastructure-service.ts` — present (362 lines)
- `src/farmbench/engine/events.ts` — present (1450 lines)
- `src/farmbench/engine/scheduler/index.ts` — present (2728 lines)
- `src/farmbench/engine/automation.ts` — present (914 lines)
- `src/farmbench/engine/observe-views.ts` — present (8852 lines)
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present (2060 lines)
- `src/farmbench/engine/scoring-nav-helpers.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present (2121 lines)
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/power-system.ts` — present (937 lines)
- `src/farmbench/engine/farm-security.ts` — present (664 lines)
- `src/farmbench/tools/registry/infrastructure.ts` — present (1308 lines)
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — present (137 lines)
- `src/farmbench/tools/registry/structures.ts` — present
- `src/farmbench/tools/registry/storage.ts` — present
- `src/farmbench/tools/registry/housing.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/engine/tile-drainage.ts` — present
- `src/farmbench/engine/finance/structure-wear-night.ts` — present
- `src/farmbench/engine/housing.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/market-system.ts` — present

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
- `docs/reference/tools/operations-3.json`

## Summary

- Source anchors checked: 52; missing: 0.
- Zero-caller write-only anchors: 1 (`field.infrastructureServiceFactor` written
  by `applyInfrastructureServiceDerates`, no reader — FE-05).
- `lat.md` references unresolved: 0.
- Runtime probes run: 0.
- Findings recorded: 16 (2 High, 6 Medium, 8 Low).

---

## Implementation verification (2026-01-01)

Runtime checks re-run against the fixed tree for all 16 findings.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/field-entrance-entity-readiness.test.ts` | 20 pass, 0 fail (46 expect calls) |
| `bun test tests/unit/r45-agent3-due-date.test.ts tests/unit/ditch-entity-readiness.test.ts` | 25 pass, 0 fail (55 expect calls) |
| `bun test tests/unit/backlog-r7-work-orders.test.ts` | 2 pass, 0 fail (15 expect calls) |
| `bunx biome check src/farmbench/engine/scheduler/index.ts src/farmbench/tools/registry-work-orders.ts tests/unit/field-entrance-entity-readiness.test.ts` | 0 errors, 5 pre-existing warnings |
| `bunx lat check` | new `field-entrance-entity-readiness` section clean; 328 pre-existing repo errors unchanged |

### Runtime evidence per finding

| Finding | Evidence test |
|---|---|
| FE-01 | `FE-01 the annual overdue clock advances at the next cycle` (2 tests) |
| FE-02 | `FE-02 a failed entrance no longer blocks its own construct order` |
| FE-03 | `FE-03 construct completion mutates the entrance and announces it` |
| FE-04 | `FE-04 the entrance wears toward its day-180 inspection risk` (2 tests) |
| FE-05 / FE-06 | `FE-05/FE-06 the entrance service factor is persisted, consumed and positive` (2 tests) |
| FE-07 | `FE-07 a blocked-field booking is refused with a repair hint` (3 tests) |
| FE-08 | `FE-08 re-inspecting a failed entrance stays a defect path` |
| FE-09 / FE-14 | `FE-09/FE-14 the status row and observation agree on the deadline` (2 tests) |
| FE-10 | `FE-10 the inspection draw is year-scoped` |
| FE-11 | `FE-11 dispose clears the persisted field derate` |
| FE-12 | `FE-12 construct repair clears the same-year failure notice stamp` |
| FE-13 | `FE-13 storm damage notice quotes the asset write-down` |
| FE-15 | `FE-15 same-day registrations get distinct default ids` |
| FE-16 | `FE-16 flood exposure never exceeds the published cap` |

### Files modified for this report

- `src/farmbench/engine/scheduler/index.ts` — queued-dispatch block notice for a
  failed access asset.
- `src/farmbench/tools/registry-work-orders.ts` — `createOperationWorkOrder`
  rejects a blocked-field booking with the gate code and enabling tool.
- `tests/unit/field-entrance-entity-readiness.test.ts` — new 20-test regression
  suite.
- `lat.md/tests/unit-entity-readiness.md` — new `field-entrance-entity-readiness`
  test spec entry.

Shared engine files also carry fixes for FE-01..FE-06 and FE-08..FE-16 landed in
this working tree (see `findings-and-fixes.md` "Implementation status").

### Not run / limitations

- No full test suite, whole-repo type check, build, or golden/reference
  regeneration was run (parallel-worker compute limits). Behaviour changes to
  the due-day clock and monthly wear can make golden/reference artifacts stale;
  they were intentionally not regenerated here.

### Environment note on `lat check`

`lat check` scans only git-tracked source files, so the untracked
`tests/unit/field-entrance-entity-readiness.test.ts` triggers one
`requires a code mention` diagnostic on the new lat section until the test file
is tracked (same environment limitation as the ditch audit).
