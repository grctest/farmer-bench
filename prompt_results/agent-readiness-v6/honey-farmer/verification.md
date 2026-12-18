# Verification

## Method

Source-first audit of `/workspace/farmer-bench` on 2026-12-18, `realism_v1` sole ruleset. Read the required design docs (all focus pages under `lat.md/`, `README.md`, `CHANGELOG.md`; plus the architecture/state/tools/scheduler/scoring/simulation/invariants/core docs), then traced the apiary loop from `TOOL_REGISTRY` through `availableToolsForState`, the generated provider schema, dispatch validation/normalization, handler, engine mutation, the Night/phase tick, observation, ledger/NAV and invariants. No source, test, catalog, configuration or `lat.md/` file was modified.

**Operator constraints honoured:** no `bun test`, no full check chain, no live model provider, no dispatcher probe (not authorized). Therefore **no finding is runtime-probed**; all are source-verified or committed-artifact.

## Persona record

| Item | Value |
|---|---|
| Seed | `honey-farmer-audit-2026` (fixed for any hypothetical run; no run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`src/farmbench/engine/scenario.ts#buildStartingState`; empty apiary at line 790) |
| Horizon | 365 days / 1,460 ticks |
| Probe | not authorized / not run |

## Symbol verification table

| Symbol | File | Read | Live caller / verdict |
|---|---|---|---|
| `createApiarySystem` | `engine/bees.ts` | direct | registered in `engine/systems.ts:185-186`, ordered `engine/tick.ts:33`; **live** |
| `updateColony` | `engine/bees.ts` | direct | called by `createApiarySystem`; **live** |
| `pollinationFactor` | `engine/bees.ts` | direct | `agronomy.ts:1403`, `crop-completion-harvest.ts:230`, observation; **live** |
| `effectiveHives` | `engine/bees.ts` | direct | passed into `pollinationFactor`/contract reads; **live** |
| `requiredHivesPerAcre` | `engine/bees.ts` | direct | `pollinationFactor`, `pollinationOffers`; **live** |
| `resolveHoneyOversupply` | `engine/bees.ts` | direct | `honeyStorageEconomics`, `manageBeesStorage`; **live, but discount never persisted** |
| `splitGate` | `engine/apiary-gates.ts` | direct | observation, `get_apiary_quality`, `manageBeesSplit`, alerts; **live; recovery blocker dead** |
| `deriveWinterRisk` | `engine/bees.ts` | direct | observation, `get_apiary_quality`; **live** |
| `assessHiveSiting` | `engine/apiary-quality.ts` | direct | apiary tick hazard; **live** |
| `geographyForageFactor` | `engine/apiary-quality.ts` | direct | place/reposition, projection; **live** |
| `bloomBonusForField` | `engine/apiary-quality.ts` | direct | apiary tick, projection; **live** |
| `harvestCapacity` | `engine/apiary-quality.ts` | direct | `harvestApiaryHoney`; **live** |
| `honeyGrade` | `engine/apiary-quality.ts` | direct | harvest, storage, projection; **live** |
| `extractionLabour` | `engine/apiary-quality.ts` | direct | `apiaryExtractionLabour`; **live** |
| `APIARY_BLOOM_CALENDAR` | `engine/calibrated-livestock.ts` | direct | `apiaryBloomActive`, observation; **live** |
| `CALIBRATED_APIARY` | `engine/calibrated-livestock.ts` | direct | winter loss, ration, fee bands, price; **live** |
| `driftExposureForPlacement` | `engine/apiary-quality.ts` | direct | `get_apiary_quality`; **live** |
| `colonyWaterHaulCostCents` | `engine/bees.ts` | direct | `manageBeesWater`; **live** |
| `DROUGHT_DEARTH_SEVERITY` | `engine/bees.ts` | direct | apiary tick forage dearth; **live** |
| `WATER_HAUL_CENTS_PER_L` | `engine/bees.ts` | direct | `colonyWaterHaulCostCents`; **live** |
| `apiaryToolEntries` | `tools/livestock/apiary.ts` | direct | exactly one `manage_bees` |
| `beesToolEntries` | `tools/livestock/bees.ts` | direct | exactly one `get_bee_treatment_guard` |
| `manageBees` | `tools/livestock/registry-livestock-bees.ts` | direct | single router |
| `manageApiaryContracts` | `tools/livestock/registry-apiary-contracts.ts` | direct | routed for four contract actions |
| `harvestApiaryHoney` | `tools/livestock/registry-apiary-harvest.ts` | direct | routed from `harvest` |
| `manageApiaryUpkeep` | `tools/livestock/registry-apiary-upkeep.ts` | direct | routed for `stand_upkeep` |
| `planHiveMove` | `tools/livestock/registry-apiary-upkeep.ts` | direct | routed for `plan_move` |
| `manageBeesExtraction` | `tools/livestock/registry-livestock-bees-actions.ts` | direct | read-only; `mintsLot:false` |
| `manageBeesGrade` | same | direct | state-derived grade, read-only |
| `manageBeesStanding` | same | direct | read-only; caller overrides leak into its quote (HNY-15) |
| `manageBeesStorage` | `tools/livestock/registry-livestock-bees-storage.ts` | direct | priced action; repeatable charge (HNY-14) |
| `apiarySaleBlocked` | `engine/food-safety.ts` | direct | markets, market-channels, livestock sales, apiary guard, lab read |
| `honeyLotHoldUntilTick` | `engine/food-safety.ts` | direct | harvest, observation, guard |
| `marketsToolEntries` | `tools/registry/markets.ts` | partial | sale/donation/disposal paths read around lines 920-1039 |
| `sellLivestockProduct` | `tools/livestock/registry-livestock-sales.ts` | direct | `sell_product` handler |
| `assertApiaryContracts` | `engine/state/invariants-livestock.ts` | direct | invariant hub |
| `buildObservation` | `engine/observe.ts` | partial | apiary/observation assembly read at 1655-1774, 4484-4516 |
| `postLedgerEntry` | `engine/ledger.ts` | by reference | used by every named ledger path; lane contract from `lat.md/finance.md` |
| `scoreFarmRun` | `engine/scoring.ts` | partial | NAV/apiary/honey-grade sections read at 400-759, 790-869, 1054-1109 |

## Evidence inventory

- **Committed artifacts:** `docs/reference/scripted-year-baseline.json` (two apiary lens counterfactuals: entries 34 `honey-humidity-storage-farmer` +65,000c NAV and 74 `20-honey-grade-buyer-bands-farmer` +55,910c cash, seed 3, both `pass`); apiary tests that must patch a honey lot `origin` before sale (`tests/unit/runner/apiary-tools.test.ts:52-59`, `tests/unit/engine/apiary-hive-management.test.ts:62-78`); the `apiary_season_loop` lifecycle driver that only inspects (`src/farmbench/runner/lifecycle-drivers.ts:919-927`).
- **Source-verified defects:** HNY-07, HNY-08, HNY-09, HNY-10, HNY-11, HNY-12, HNY-13, HNY-14, HNY-15, HNY-16, HNY-17, HNY-18, HNY-19, HNY-20, HNY-21, HNY-22, HNY-23, HNY-24, HNY-25.
- **Historical leads only:** the scenario's HNY-01..06 notes and the prior `agent-environmental-readiness-v2` / `agent-sales-readiness-v2` honey reports; none was used to establish current status.

## Coverage gaps and limits

- **No runtime probe:** no seed was played; no tool was dispatched. Dispatcher admission, tick behavior and hashes are inferred from source only.
- **Arithmetic is source-derived:** honey yield and net margin in `06-sale-and-profit.md` depend on stated assumptions (forage 0.6-0.8, near-full health), not measured draws.
- **Docs not exhausted:** the long UI-focused pages (`web-client.md`, `operator-dashboard.md`) and several peripheral root pages were not read line by line; they do not own any apiary settlement rule.
- **No test suite executed:** test files cited are committed artifacts, not runtime evidence.
- **Second cycle:** not run; the year-boundary paths (`winterLossAppliedYearIndex`, `storageDays` reset at day 1, per-year contract offers) were read in source only.
