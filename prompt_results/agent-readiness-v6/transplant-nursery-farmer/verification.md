# Verification

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe, `bun test`, full check chain, or live provider was run.

## Audit parameters (declared)

- Seed: `transplant-nursery-seed-1` (declared reference; not executed)
- Ruleset: `standard` (`SPATIAL_DEFAULTS`: 1 m cells, zones and grid enabled)
- Opening scenario: default standard 365-day opening (`F-001` 40 acres, two 20-acre zones, 10,000,000¢ cash)
- Horizon: 365 days (1,460 ticks)

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Production callers / occurrences | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS` | yes | yes | yes | 7 (engine + registry + docs) | source-verified |
| `src/farmbench/engine/transplants.ts#raiseTransplants` | yes | yes | yes | 3 (registry + tests) | source-verified |
| `src/farmbench/engine/transplants.ts#useTransplantBatch` | yes | yes | yes | 2 production (handler) + tests | source-verified |
| `src/farmbench/engine/transplants.ts#transplantAlerts` | yes | yes | yes | 2 production (observe-views, greenhouse) | source-verified |
| `src/farmbench/engine/transplants.ts#transplantWeatherFactor` | yes | yes | yes | tests only (duplicate of private helper) | source-verified |
| `src/farmbench/engine/transplants.ts#advanceTransplantNight` | yes | yes | yes | 1 production (`labor-system.ts:577`) | source-verified |
| `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | yes | yes | 1 production (`registry.ts`) | source-verified |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | yes | production (`field-work.ts`, handler) | source-verified |
| `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | yes | **0 production** (Playwright comment only) | source-verified |
| `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion` | yes | yes | yes | **0 production** (test-only alias) | source-verified |
| `src/farmbench/engine/crop-zones.ts#validateZonePlant` | yes | yes | yes | called by `plantZone`/`replantZone` | source-verified |
| `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` | yes | yes | yes | 2 production (`scheduler/index.ts`) | source-verified |

## Source files cited

- `src/farmbench/engine/transplants.ts`
- `src/farmbench/engine/greenhouse-climate.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/crop-zones.ts`
- `src/farmbench/engine/water-operations.ts`
- `src/farmbench/engine/emergency-response.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/run-config.ts`
- `src/farmbench/engine/protected-cultivation.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-foundation.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants-advanced-systems.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/crop-animal-expansion.ts`
- `src/farmbench/tools/registry/greenhouse.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/registry-work-order-planting.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/catalog/data/products/seed.json`
- `src/farmbench/catalog/seed-populations.ts`
- `src/farmbench/catalog/economics.ts`

## lat.md references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/crops.md#Greenhouse climate and IPM` | yes | nursery batch statement (lines ~150-170) matches current `transplants.ts`; the docs' "health reduces under humidity and permits recovery" matches `advanceTransplantNight` |
| `lat.md/crops.md#Crop development` | yes | stand establishment from plugs described via `applyCropWorkOrderCompletion` |
| `lat.md/crops.md` | yes | crop entity audit contract |
| `lat.md/enterprise-economics.md#Varieties and soil grading` | yes | variety/yield authority; relevant to seed/establishment pricing |
| `lat.md/lat.md` | yes | module map; transplant wiring items named as post-remediation |
| `lat.md/tool-catalog.md` | yes | current registry map |
| `lat.md/tool-plumbing.md` | yes | work-order variants |
| `lat.md/tools.md` | yes | dispatcher/validation/observation contract |

## Evidence matrix by verification level

| Level | Result |
|---|---|
| Registry exposure (`TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`) | `raise_transplants` and `plant_transplants` are unique entries (orders 153/154) and provider-visible; no placeholder. `source-verified` |
| Availability (`availableToolsForState`) | Both admitted in `M/A/E`; no `available` predicate or domain prerequisite. `source-verified` |
| Dispatch / validation (`validateToolArgs`, `invokeTool`, `assertStateInvariants`) | Closed schema validated; state invariants executed after each non-read-only call. `source-verified` |
| Handler → engine mutation | `raiseTransplants` mutates batches + ledger; `createPlantingWorkOrder` + `useTransplantBatch` mutate field markers/batch removal; zoned effect data patched. `source-verified` |
| Scheduler / Night | `advanceTransplantNight` in `runNightDomainPasses`; plant completion through `scheduler/index.ts` → `applyZoneDECommit` → `applyCropWorkOrderCompletion`. `source-verified` |
| Persisted state / invariants | `invariants-extra.ts:190-214`, `invariants-foundation.ts:96-97`, `invariants.ts:1105-1107/1202-1204`, `invariants-advanced-systems.ts:443-447`. `source-verified` |
| Observation / alerts | `transplants` slice in `observe.ts:6547`; greenhouse status; top-level alert gap F102-09. `source-verified` |
| Ledger / NAV | plug cost `seed` debit / `cash` credit; no batch asset in `scoring.ts`; no second-cycle reuse. `source-verified` |
| Runtime behavior | **Not re-probed** (no operator authorization). All runtime claims are marked source-derived. |

## Cross-check of prior report claims

- Previous report's only finding (zero-caller `zoneStandPlanterParity`) is confirmed at `crop-zones.ts:625` and is retained as F102-07 (Low).
- The prior audit's resolved list in the task prompt is confirmed at current symbols (see `findings-and-fixes.md` "Re-verified resolved items").
- The prompt's still-open F102-02 is confirmed at `useTransplantBatch`/`weatherFactorForNightMin` and recorded as low.
- No source, tests, catalogs, configuration or `lat.md/` files were modified; `prior/` and `probes/` (absent in this folder) were not touched.

## Summary

- Prompt-listed anchors resolved: 6/6 files, 8/8 symbols.
- Zero-production-caller anchors: `zoneStandPlanterParity` (F102-07), `applyReplantFieldCompletion` (F102-08), `transplantWeatherFactor` (test-only, F102-11).
- Critical findings: 1 (F102-03). High: 1 (F102-06). Medium: 2 (F102-04, F102-05). Low: 6 (F102-02, F102-07, F102-08, F102-09, F102-10, F102-11).
- Runtime status: not probed; verdict is source-derived.


## Post-remediation verification (2026-12-31)

Source re-checked and remediated against the current tree. Narrow checks only; no full suite, build, or golden regeneration was run.

### Commands and results

| Command | Result |
|---|---|
| `bunx biome check src/farmbench/engine/transplants.ts src/farmbench/engine/crop-zone-commit.ts src/farmbench/engine/observe-views.ts src/farmbench/engine/water-operations.ts src/farmbench/engine/emergency-response.ts src/farmbench/tools/registry.ts src/farmbench/tools/registry/crop-animal-expansion.ts tests/unit/agent-readiness-v6-transplant-nursery-farmer.test.ts` | Pass (format applied to `transplants.ts`; 4 pre-existing shadowing warnings remain) |
| `bun test tests/unit/agent-readiness-v6-transplant-nursery-farmer.test.ts tests/unit/transplant-chill-settlement.test.ts` | Pass — 21 tests, 0 fail |
| `bun test tests/precision-inputs.test.ts tests/unit/wire-canonical-helpers.test.ts` | Pass — 17 tests, 0 fail |
| `bun test tests/harvest-context.test.ts tests/unit/engine/replant-seed-guard.test.ts` | 7 pass, 1 fail (pre-existing `weed charges dedupe on a dedicated order-id marker` ledger-fixture failure, outside transplant scope) |
| `bun test tests/unit/v6-domain-night.test.ts tests/unit/engine/flood-waterlogging-remediation.test.ts` | 21 pass, 4 fail (pre-existing drainage/perennial/predation/power tests, outside transplant scope) |
| `bun test tests/unit/entity-readiness/equipment-greenhouse.test.ts` | Pass — 25 tests, 0 fail |
| `bun test tests/unit/agent-readiness-v6-transplant-nursery-farmer.test.ts tests/unit/engine/v3-w3b-owned-fixes.test.ts -t "transplant"` | Pass — 10 tests, 0 fail (stale `TRANSPLANT_EXPIRED` expectation updated to current contract) |

### Regression coverage added

`tests/unit/agent-readiness-v6-transplant-nursery-farmer.test.ts` — 15 tests covering F102-02, F102-03, F102-04, F102-05, F102-06, F102-07, F102-08, F102-09, F102-10, F102-11.

### Files changed

- `src/farmbench/engine/transplants.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/water-operations.ts`
- `src/farmbench/engine/emergency-response.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/crop-animal-expansion.ts`
- `src/farmbench/catalog/data/products/seed.json`
- `src/farmbench/catalog/data/realism/seed_skus.json`
- `tests/unit/agent-readiness-v6-transplant-nursery-farmer.test.ts` (new)
- `tests/unit/engine/v3-w3b-owned-fixes.test.ts` (stale transplant expectation only)

