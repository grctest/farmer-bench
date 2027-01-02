# Verification

Source-only verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No fixed-seed dispatcher probe, `bun test`, check chain or live model provider was run
(no operator authorization was supplied). Every finding and gate in this report is therefore
`source-verified`; none is `runtime-probed`.

## Configuration recorded (not executed)

| Item | Value |
|---|---|
| Seed | `farmbench-seed-cheese-001` (proposed; no run) |
| Ruleset | default `standard` |
| Opening scenario | Standard tier: 10,000,000¢ cash, full observability |
| Horizon | 365 days (yearIndex 0→1), 1,460 ticks |

## Source symbol anchors

| Anchor | File present | Symbol present | Evidence class | Notes |
|---|---|---|---|---|
| `engine/value-added-processing.ts#PROCESSING_LINES` | yes | yes (line 61) | source-verified | `cheese` profile matches prompt |
| `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes (211) | source-verified | single register reader |
| `engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes (667) | source-verified | live at both outlets |
| `engine/value-added-processing.ts#buildProcessingLine` | yes | yes (785) | source-verified | ledger + structure |
| `engine/value-added-processing.ts#processValueAddedBatch` | yes | yes (945) | source-verified | real lot draw + mint |
| `engine/value-added-processing.ts#advanceProcessingNight` | yes | yes (1299) | source-verified | live from `labor-system.ts` |
| `engine/value-added-processing.ts#disposeExpiredFinishedGood` | yes | yes (1413) | source-verified | costed disposal |
| `engine/value-added-processing.ts#decommissionProcessingLine` | yes | yes (893) | source-verified | release path |
| `engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` | yes | yes (299) | source-verified | 0.6 |
| `engine/value-added-processing.ts#MAX_PROCESSING_LINES` | yes | yes (293) | source-verified | 6 |
| `engine/value-added-processing.ts#MAX_PROCESSING_BATCHES` | yes | yes (296) | source-verified | 24 |
| `engine/value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` | yes | yes (403) | source-verified | 25 |
| `engine/labor-system.ts#runNightDomainPasses` | yes | yes (551, internal) | source-verified | live caller of the Night pass |
| `engine/postharvest.ts#POSTHARVEST_LINES` | yes | yes (47) | source-verified | crop-only; no cheese |
| `engine/postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS` | yes | yes (185) | source-verified | 7 |
| `engine/postharvest.ts#processHarvestLot` | yes | yes (508) | source-verified | crop grading path |
| `engine/postharvest.ts#postharvestProduceGrade` | yes | yes (108) | source-verified | crop-only |
| `engine/crop-quality.ts#harvestGradeForCrop` | yes | yes (2922) | source-verified | crop-only |
| `engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes (2853) | source-verified | crop-only |
| `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes (397) | source-verified | unrelated to cheese |
| `engine/scoring.ts#computeNav` | yes | yes (1141) | source-verified | structures bucket |
| `engine/tick.ts#runTick` | yes | yes (83) | source-verified | phase + invariants |
| `engine/observe.ts#buildObservation` | yes | yes (5509) | source-verified | emits `valueAdded` |
| `engine/observe-alerts.ts#valueAddedObservation` | yes | yes (2619) | source-verified | capacity/age/price |
| `engine/observe-alerts.ts#valueAddedAlerts` | yes | yes (2540) | source-verified | spoilage/pending alerts |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes (256) | source-verified | registers the value-added check |
| `engine/state/invariants-extra.ts#assertValueAddedState` | yes | yes (1030) | source-verified | bounds ids/days/kg |
| `engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes (17) | source-verified | `standard` = 0.28 collision |
| `tools/registry.ts#availableToolsForState` | yes | yes (1093) | source-verified | `sell_product` re-exposure |
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | source-verified | duplicate names throw |
| `tools/registry/value-added-processing.ts#valueAddedToolEntries` | yes | yes | source-verified | 5 tools |
| `tools/registry/market-channels.ts#sell_direct` | yes | yes (499) | source-verified | finished-good outlet |
| `tools/registry/markets.ts#sell_product` | yes | yes (1372) | source-verified | finished-good outlet |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes (252) | source-verified | schema boundary |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes (354) | source-verified | alias normalisation |
| `runner/dispatcher.ts#idempotencyKey` | yes | yes (939) | source-verified | rounds-keyed without `callId` |

## Source files read

- `src/farmbench/engine/value-added-processing.ts`
- `src/farmbench/engine/postharvest.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe.ts`, `observe-views.ts`
- `src/farmbench/engine/tick.ts`, `systems.ts`, `clock.ts`
- `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/market-sale-paths.ts`, `grade-discounts.ts`, `markets.ts`
- `src/farmbench/engine/community.ts`, `food-safety.ts`, `lender.ts`
- `src/farmbench/engine/observe-views-slices.ts`, `profit-opportunities.ts`
- `src/farmbench/engine/dairy-operations.ts`
- `src/farmbench/tools/registry.ts`, `registry-types.ts`, `registry/value-added-processing.ts`,
  `registry/market-channels.ts`, `registry/markets.ts`, `registry/structures.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`
- `src/farmbench/catalog/data/products/livestock.json`, `markets/markets.json`,
  `run-modes/modes.json`, `animals/animals.json`

## Documentation read

`README.md`, `CHANGELOG.md`, and the non-test Markdown directly under `lat.md/` (notably
`crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `machinery-labor.md`,
`finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`,
`invariants.md`, `state-seams.md`, `flowers.md`, `community-welfare.md`).
`plans/` and `deferred/` were not read for current status.

## What was NOT done

- No fixed-seed dispatcher probe (`invokeTool`) was executed; runtime behaviour is not
  claimed. A probe requires explicit operator authorization.
- No `bun test`, no full check chain, no live model provider.
- No source, test, catalog, config or `lat.md/` file was modified.
- `prior/` and `probes/` folders (if present) were left untouched; none existed in this
  report directory at the time of writing.

## Summary

- Source anchors checked: 35; missing: 0.
- lat.md documents read: 12+; unresolved references: 0.
- Findings: 8 source findings (3 Medium, 5 Low) + 1 Medium economic calibration finding.
- Overall verdict: **Partially functional** (source-verified, runtime not probed).


## Implementation verification (2027-01-02)

Commands run in `/workspace/farmer-bench`, narrowest scope only:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/processing-cheese-line.test.ts` | **pass** — 9 tests, 70 `expect()` calls (new regression suite for F-01..F-08 and E-01) |
| `bun test tests/unit/entity-readiness/processing-butter-line.test.ts` | **pass** — 11 tests |
| `bun test tests/unit/agent-sales-readiness-v2-value-added.test.ts` | **pass** — 6 tests (fixture gained the matching structure and traceability now breaks on the finished lot, not the batch record) |
| `bun test tests/unit/processing-fixes-gates.test.ts` | 10/12 pass; the two failing graded-potato tests fail with `UNIT_MISMATCH` on a pre-existing shared-tree catalog/unit gate unrelated to this report (unchanged by this work). The three lien-guard tests now pass after the fixture gained the matching structure |
| `bunx biome check` on the 9 touched source/test files | no errors from these edits (4 pre-existing `noShadow` warnings in shared files; formatting applied to the edited files) |
| `lat check` | ran to completion; the three edited `lat.md` files (`crop-operations.md`, `marketing-channels.md`, `crops.md`) report no new broken links from this work (pre-existing/concurrent errors elsewhere remain, e.g. missing `FROST_CROP_HARDINESS_C`) |
| `bun test tests/unit/tools/wave-a-value-added.test.ts` | fails at `manage_livestock collect` (`VALIDATION_ERROR`: "milk is collected in the catalogue lb unit") from a concurrent shared-tree change outside this report's scope; not caused by these edits |

Runtime probe evidence: the new `processing-cheese-line.test.ts` drives the real engine and
tool handlers (`build_processing_line`, `process_value_added_batch`, `get_value_added_status`,
`sell_product`, `sell_direct`, `validateToolArgs`, `assertValueAddedState`), so the
previously source-only findings now have runtime coverage.
