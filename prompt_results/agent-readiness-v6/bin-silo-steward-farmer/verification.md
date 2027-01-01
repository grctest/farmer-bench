# Verification

Re-verified on 2026-12-30 against the current `src/` and `lat.md/` tree, after
implementing F-01..F-07. The targeted regression suite was executed (see
"Commands run" below); no live provider was called and no 365-day dispatcher
probe was run.

## Probe status

| Item | Status |
|---|---|
| Targeted unit/regression tests | **run** — 19 pass, 0 fail (81 assertions) |
| `bunx biome check` on touched files | **run** — 0 errors (3 pre-existing `noShadow` warnings) |
| Fixed-seed 365-day dispatcher probe | not run (no operator authorization) |
| Full check chain | not run (out of scope) |
| Live model provider | not called |
| Runtime success for the 365-day season claimed | **no** |
| Economic viability claimed | **no** |
| Seed/ruleset/scenario/horizon recorded for a future probe | seed `1`, `realism_v1`, `standard`/`full`, default opening scenario, 365 days |

## Commands run (2026-12-30)

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-bin-silo-steward.test.ts tests/storage-bin-prep.test.ts` | **pass** — 19 pass, 0 fail |
| `bunx biome check --write tests/unit/agent-readiness-v6-bin-silo-steward.test.ts tests/storage-bin-prep.test.ts` | formatted the two test files |
| `bunx biome check tests/unit/agent-readiness-v6-bin-silo-steward.test.ts tests/storage-bin-prep.test.ts src/farmbench/tools/settlement-guard.ts src/farmbench/engine/markets.ts src/farmbench/engine/market-system.ts src/farmbench/engine/state/invariants.ts src/farmbench/tools/registry/storage.ts src/farmbench/engine/storage-logistics.ts src/farmbench/engine/crop-quality.ts src/farmbench/engine/observe-views-slices.ts src/farmbench/tools/registry/infrastructure.ts` | **pass** — 0 errors, 3 pre-existing warnings |

## Post-implementation finding verification

| Finding | Verified by | Result |
|---|---|---|
| F-01 pest gate on every sale outlet | F-01 suite (3 tests) + source trace through `lotSettlementGuard`, `markets.ts`, `market-system.ts` | pass |
| F-02 invariant accepts lb oilseed | F-02 suite (3 tests incl. negatives) | pass |
| F-03 in-year re-prep / bait upgrade | `storage-bin-prep.test.ts` prep_bin idempotency suite (4 tests) | pass |
| F-04 cross-year prep freshness | `storage-bin-prep.test.ts` stamp/status suites + F-04 suite + cross-year Night shrink test | pass |
| F-05 move capacity on bushel basis | F-05 suite (3,000 lb moves, 60,000 lb refused) | pass |
| F-06 bin-safety air/temperature authority | F-06 suite (provisional vs recorded) | pass |
| F-07 wet barley single Night shrink | F-07 suite (sweep keeps quantity; Night shrinks once) | pass |

## Source-only re-verification (original audit baseline)

## Prompt-cited symbol anchors

| Anchor | File | Present | Reached by live caller | Evidence |
|---|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes (registry index) | source-verified |
| `tools/registry.ts#providerVisibleTools` | yes | yes | yes | source-verified |
| `tools/registry.ts#availableToolsForState` | yes | yes | yes | source-verified |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | source-verified |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | source-verified |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | source-verified |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | yes (`dispatcher.ts`) | source-verified |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | source-verified |
| `runner/dispatcher.ts#invokeTool` | yes | yes | yes | source-verified |
| `tools/registry/storage.ts#storageToolEntries` | yes | yes | yes | source-verified |
| `tools/registry/observability.ts#getStorageStatus` | yes (module-local const) | yes | yes via `observabilityToolEntries` | source-verified |
| `engine/drying.ts#grainStorageRiskReadout` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#binPrepSpoilageMultiplier` | yes | yes | yes (`market-system.ts`) | source-verified |
| `engine/storage-logistics.ts#BIN_PREP_COST_CENTS` | yes | yes | yes | source-verified |
| `engine/market-system.ts#createMarketSystem` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#binMixingDecision` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#transferGrainLot` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#rootQuantityCwt` | yes | yes | yes | source-verified |
| `engine/drying.ts#aerateGrainLot` | yes | yes | yes (`aerateStorage`) | source-verified |
| `engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes (`market-system.ts`) | source-verified |
| `engine/drying.ts#grainNightShrinkLoss` | yes | yes | yes | source-verified |
| `engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | source-verified |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes (`agronomy.ts`) | source-verified |
| `engine/markets.ts#grainGradeAfterAging` | yes | yes | yes | source-verified |
| `engine/elevator.ts#settlementGradeAfterStorage` | yes | yes | yes | source-verified |
| `tools/registry/logistics.ts#logisticsToolEntries` | yes | yes | yes | source-verified |
| `engine/elevator.ts#elevatorMoistureDisposition` | yes | yes | yes | source-verified |
| `engine/elevator.ts#inspectionDefectReveal` | yes | yes | yes | source-verified |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes (`dispatcher.ts`, `scheduler/index.ts`) | source-verified |
| `engine/bin-entry.ts#assertBinEntryState` | yes | yes | yes | source-verified |
| `engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | source-verified |
| `engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` | yes | yes | yes | source-verified |
| `engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | source-verified |

No prompt-cited anchor is missing. `getStorageStatus` is a local const in
`observability.ts`; it is reachable through the exported
`observabilityToolEntries` array, so the prior "not exported" note was not a
functional defect.

## lat.md references consulted

`lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`,
`lat.md/machinery-labor.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`,
`lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`
(all present).

## Key behavioural traces re-derived

| Behaviour | Result | Evidence |
|---|---|---|
| `prep_bin` cost 2,500c posted once | pass | source-verified |
| Empty-bin fraction enforced in tool | pass | source-verified |
| Empty-bin fraction enforced at Night | pass (`storedQuantity` passed) | source-verified |
| `binPrepSpoilageMultiplier` 0.6 / 0.45 | pass | source-verified |
| Prep survives year boundary | pass (F-04 fixed; absolute run days) | source-verified + test-verified |
| Same-year re-prep / bait upgrade | pass (F-03 fixed; full year+day+bait key) | source-verified + test-verified |
| `store_grain` capacity & spread gates | pass (bu grain) | source-verified |
| `lb` oilseed assignment survives invariant | pass (F-02 fixed) | source-verified + test-verified |
| `move` capacity for lb oilseed | pass (F-05 fixed; `binOccupancyBu`) | source-verified + test-verified |
| Aeration fan cost/air caller-proof (H-42-1) | pass | source-verified |
| Aeration fan-hour cap | pass | source-verified |
| Wet-holding clock advances each phase | pass | source-verified |
| Silo heating shrink (M-42-2) | pass | source-verified |
| Failed-asset 2× spoilage | pass | source-verified |
| Repair avoids duplicate charge | pass | source-verified |
| Pest gate on haul | pass | source-verified |
| Pest gate on spot/direct/settle | pass (F-01 fixed; shared `lotSettlementGuard`) | source-verified + test-verified |
| Bin-safety grain temperature authority | pass (F-06 fixed) | source-verified + test-verified |
| Settlement replay key | pass | source-verified |
| Wet barley double shrink | pass (F-07 fixed; `nightGrainOwned`) | source-verified + test-verified |
| NAV includes inventory + structures | pass | source-verified |

## Summary

- Anchors checked: 39 — missing: 0
- Findings: 1 Critical, 1 High, 4 Medium, 1 Low (F-01..F-07) — **all 7 implemented and verified**
- Resolved since prior audit: H-42-1, M-42-2; M-42-3 fully fixed by F-03/F-04
- Overall verdict: **Fully functional — technical support verified** (source-verified + targeted tests passing)
- Economic verdict: **not verifiable** (no fixed-seed 365-day run)
