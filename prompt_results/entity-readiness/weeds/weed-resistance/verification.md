# Verification record — `weed-resistance`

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
| `resistanceFactorAfterSpray` | present, two live callers | src/farmbench/engine/application-constraints.ts:1432; agronomy.ts:323; spatial-nutrients-spray-health.ts:861 |
| `RESISTANCE_SAME_MODE_TRIP` | present = 2 | src/farmbench/engine/application-constraints.ts:1421 |
| `RESISTANCE_UNDERDOSE_INCREMENT` | present = 0.15 | src/farmbench/engine/application-constraints.ts:1424 |
| `projectResistanceTrajectory` | present, **zero production callers** | src/farmbench/engine/pests.ts:651 |
| `tankMixConflict` | present; only `false` in production | agronomy.ts:326; spatial-nutrients-spray-health.ts:864; pests.ts:680 (advisory) |
| `underDosed` | present; true only in zone path | spatial-nutrients-spray-health.ts:862; agronomy.ts:324 (false) |
| `fieldMoaResistance` / `MECHANICAL_RESISTANCE_RELIEF_PER_PASS` | present | src/farmbench/engine/agronomy.ts:287 / :278 |
| `sprayResistanceDecision` / `sprayThresholdBlock` / `withRecordedSprayMode` | present | src/farmbench/tools/registry/field-work-resistance.ts:20 / :91 / :26 |
| `weedToolDecision` / `WEED_TOOL_ECONOMICS` / `weedToolForOrder` / `weedPassChargeCents` | present | src/farmbench/engine/application-constraints.ts:721 / :1333 / :807 / :1351 |
| `scoutingVisibleResistance` / `weedLadderCostOrdering` | present, zero callers | src/farmbench/engine/application-constraints.ts:1456 / :1359 |
| `weedCompletionCharges` | present, live | src/farmbench/engine/agronomy.ts:342, :1509 |
| `advanceWeedSeedbank` / `decayHerbicideCarryover` / `projectWeedSeedbank` | present | src/farmbench/engine/soil.ts:1131 / :1206 / :1155 |
| `runTick` / `buildObservation` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; observe.ts:2170; scoring.ts:930; state/invariants.ts:98 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401 / :541 / :607 / :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts; tools/registry-types.ts; runner/dispatcher.ts:805 |
| `scout_field` / `spray_field` / `start_work_order` / `activate_work_order` / `get_field_status` | present, single registration | field-work.ts:403 / :134; scheduler.ts:302 / :328; observability.ts:317 |
| Absent symbols | none among prompt citations | grep over src/farmbench/**/*.ts |

## Tool-name check

All cited tool names resolve once in `TOOL_REGISTRY`. `spray_field` admits `tankMixIds`/`tank_mix_ids` in fallback JSON and rejects incompatible mixes at `registry-work-orders.ts:1481-1491`, but no resistance caller consumes them. No `resistance`-named tool exists; the identity surface is `scout_field`.

## Caller search

`resistanceFactorAfterSpray` — agronomy.ts:323 (standard), spatial-nutrients-spray-health.ts:861 (realism_v1), pests.ts:677 (advisory). `projectResistanceTrajectory` — none. `tankMixConflict:true` — none. `fieldMoaResistance` — agronomy.ts:1059 and field-work-resistance.ts:21. `field.sprayApplications` — written crop-operations.ts:763, read only by observability.ts:671 and zone logic, not by `fieldMoaResistance`. `scoutingVisibleResistance`, `weedLadderCostOrdering` — zero callers.

## Non-claims

- No runtime success, profitable season or terminal-state completion is claimed. Source arithmetic is used only to identify defects or gaps.
- The advisory projection and dead increments are reported as gaps, not credited as settlement.
- Committed artifacts (`README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`) contain no resistance-specific profitability evidence.

## Output scope

- Files written only under `entity-readiness/weed/weed-resistance/`. No `src/`, `tests/`, catalog, config, `lat.md/` or `plan-prompt/` file was modified.
