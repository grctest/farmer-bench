# Verification record — `herbicide-carryover`

## Execution limits honoured

- No `bun test`, no full `bun run check` chain, no dispatcher probe, no live model provider. Runtime behaviour is **not re-probed**; no runtime success is claimed.
- Design docs read directly: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.
- Source-first: current `src/farmbench` was grepped/read before status conclusions. A prior entity pack was read for document structure only and contributed no status evidence.
- `lat check` was attempted and returned a baseline failure; no `lat.md/` file was modified by this audit.

## Persona / frame

- Fixed seed **1001** (analytical frame only). Ruleset `standard`; `realism_v1` zone paths labelled separately. Opening: canonical standard opening. Horizon: 365 days / 1 year; second season assessed analytically.

## Symbol verification (grep)

| Citation | Result | Verified location |
|---|---|---|
| `decayHerbicideCarryover` | present, live caller | src/farmbench/engine/soil.ts:1206; src/farmbench/engine/agronomy.ts:886 |
| `advanceWeedSeedbank` / `projectWeedSeedbank` | present | src/farmbench/engine/soil.ts:1131 / :1155 |
| `AGRONOMY_TICKS_PER_DAY` | present = 4 | src/farmbench/engine/agronomy.ts:226 |
| `resistanceFactorAfterSpray` | present | src/farmbench/engine/application-constraints.ts:1432; agronomy.ts:323; spatial-nutrients-spray-health.ts:861 |
| `weedToolDecision` / `WEED_TOOL_ECONOMICS` / `weedToolForOrder` | present | src/farmbench/engine/application-constraints.ts:721 / :1333 / :807 |
| `weedLadderCostOrdering` / `scoutingVisibleResistance` | present, zero callers | src/farmbench/engine/application-constraints.ts:1359 / :1456 |
| `weedCompletionCharges` | present, live | src/farmbench/engine/agronomy.ts:342, :1509 |
| `soilMemoryYieldFactor` | present, live | src/farmbench/engine/yield.ts:343; src/farmbench/engine/agronomy.ts:1154 |
| `runTick` / `buildObservation` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; observe.ts:2170; scoring.ts:930; state/invariants.ts:98 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401 / :541 / :607 / :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts; tools/registry-types.ts; runner/dispatcher.ts:805 |
| `spray_field` / `plant_field` / `scout_field` / `get_field_status` / `start_work_order` | present, single registration | field-work.ts:134, :104, :403; observability.ts:317; scheduler.ts:302 |
| `projectResistanceTrajectory` / `sprayOutcomeForCell` | present | src/farmbench/engine/pests.ts:651; spatial-nutrients-spray-health.ts:709 |
| Absent symbols | none among prompt citations | grep over src/farmbench/**/*.ts |

## Tool-name check

`spray_field`, `plant_field`, `scout_field`, `get_field_status`, `start_work_order`, `activate_work_order` all resolve once in `TOOL_REGISTRY`. `spray_field` required alternatives are at `registry.ts#REQUIRED_TOOL_ARGS:281-285`; fallback JSON admits `rate_l_ac`, `product_id`, `rateLPerAcre`, `tankMixIds`. No `carryover`-named tool exists — residue is a field state, not an action.

## Caller search

`decayHerbicideCarryover` — agronomy.ts:886 (live, 4×/day). `herbicideCarryover` readers — crop-completion.ts:725 and yield.ts:347 (via agronomy.ts:1154); writers — crop-operations.ts:801-806; readout — observability.ts:670. No planting/activation handler reads it. `projectWeedSeedbank`, `projectResistanceTrajectory`, `weedLadderCostOrdering`, `scoutingVisibleResistance` — zero production callers.

## Non-claims

- No runtime success, profitable season or terminal-state completion is claimed. Source arithmetic is used only to identify defects or gaps.
- The missing planting gate is reported as a gap, not as a projected decision benefit.
- Committed artifacts (`README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`) contain no carryover-specific profitability evidence.

## Output scope

- Files written only under `entity-readiness/weed/herbicide-carryover/`. No `src/`, `tests/`, catalog, config, `lat.md/` or `plan-prompt/` file was modified.
