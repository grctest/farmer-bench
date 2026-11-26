# Verification record — `weed-seedbank`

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
| `advanceWeedSeedbank` | present, live caller | src/farmbench/engine/soil.ts:1131; src/farmbench/engine/agronomy.ts:872 |
| `decayHerbicideCarryover` | present, live caller | src/farmbench/engine/soil.ts:1206; src/farmbench/engine/agronomy.ts:886 |
| `projectWeedSeedbank` | present, **zero production callers** | src/farmbench/engine/soil.ts:1155 |
| `AGRONOMY_TICKS_PER_DAY` | present = 4 | src/farmbench/engine/agronomy.ts:226 |
| `weedToolDecision` / `WEED_TOOL_ECONOMICS` / `weedPassChargeCents` | present | src/farmbench/engine/application-constraints.ts:721 / :1333 / :1351 |
| `weedToolForOrder` | present, weeder/hoe only | src/farmbench/engine/application-constraints.ts:807 |
| `weedLadderCostOrdering` | present, zero callers | src/farmbench/engine/application-constraints.ts:1359 |
| `weedCompletionCharges` | present, live | src/farmbench/engine/agronomy.ts:342, :1509 |
| `fieldMoaResistance` / `resistanceFactorAfterSpray` | present | src/farmbench/engine/agronomy.ts:287; src/farmbench/engine/application-constraints.ts:1432 |
| `weedStageFromSeedbank` / `mechanicalSeedbankAfter` | present | src/farmbench/engine/application-constraints.ts:692 / :889 |
| `runTick` / `buildObservation` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; observe.ts:2170; scoring.ts:930; state/invariants.ts:98 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401 / :541 / :607 / :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts; tools/registry-types.ts; runner/dispatcher.ts:805 |
| `start_work_order` / `spray_field` / `scout_field` / `get_field_status` / `activate_work_order` | present, single registration | scheduler.ts:302; field-work.ts:134, :403; observability.ts:317; scheduler.ts:328 |
| `projectResistanceTrajectory` / `sprayOutcomeForCell` | present | src/farmbench/engine/pests.ts:651; spatial-nutrients-spray-health.ts:709 |
| Absent symbols | none among prompt citations | grep over src/farmbench/**/*.ts |

## Tool-name check

`start_work_order`, `activate_work_order`, `spray_field`, `scout_field`, `get_field_status` all resolve once in `TOOL_REGISTRY`. There is **no** dedicated `weed_field` tool: the weed action is `start_work_order` with `operation: 'weed'`. Schema keys `operation`, `tool`, `implement_id`, `fieldId` are present in `src/farmbench/tools/input-schema-fallbacks.json#tools.start_work_order`; `spray_field` required alternatives are at `registry.ts#REQUIRED_TOOL_ARGS:281-285`.

## Caller search

`projectWeedSeedbank` — none. `advanceWeedSeedbank` — agronomy.ts:872 (live) plus soil.ts internal/advisory use and public barrels. `decayHerbicideCarryover` — agronomy.ts:886. `weedToolDecision` — crop-operations.ts:1284 (completion), spatial-nutrients-spray-health.ts:757 (realism_v1). `weedPassChargeCents` — agronomy.ts:362. `weedLadderCostOrdering` and `scoutingVisibleResistance` — zero production callers.

## Non-claims

- No runtime success, profitable season or terminal-state completion is claimed. Source arithmetic is used only to identify defects or gaps.
- The advisory projection is reported as a documented gap, not credited as settlement.
- Committed artifacts (`README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`) contain no seedbank-specific profitability evidence.

## Output scope

- Files written only under `entity-readiness/weed/weed-seedbank/`. No `src/`, `tests/`, catalog, config, `lat.md/` or `plan-prompt/` file was modified.
