# Verification — fish pond

## Execution limits (explicit)

- **No runtime probe was performed.** No authorized fixed-seed public-dispatcher probe exists in this audit; there are no recorded tool calls, response hashes or runtime state snapshots.
- **No tests, lint, typecheck, `lat check`, full check chain or live model provider was run.** Only `read`, `grep`, `glob` and `bash` directory/listing operations were used, all read-only against source and documentation.
- All claims below are **source-verified** or **committed-artifact**; none is **runtime-probed**. Historical plans/prior `prompt_results/` were not used as current truth.

## Run identity recorded

| Field | Value |
|---|---|
| Seed | `1` primary; `2` and `3` recorded as repeat identity only, no execution |
| Ruleset | `standard` (`VALID_RULESETS` in `src/farmbench/engine/run-config.ts` also allows `realism_v1`) |
| Livestock detail | `herd` (`standard` forces `herd`; fish ponds are outside detail selection) |
| Horizon | 365 days baseline; 730 days for year-boundary carry-over assertions |
| Weather/observability | `full`; `realism_v1` noted only as the spatial/weather variant where `dailyWeather` drought matters |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist`; negative chains are source-derived counterfactuals |

## Source-derived checks performed

1. Read the whole current `src/farmbench/engine/animal-enterprises.ts` (1086 lines), including all pond constants, state interfaces and six pond handlers.
2. Verified `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` (nine ids, no `fish`) and `#ClosedAnimalIdSchema` (explicitly rejects `fish`); `parseAnimalCatalog` is the catalog loader, not a fish registry.
3. Verified the eight fish tool entries and their exact argument coercion in `src/farmbench/tools/registry/crop-animal-expansion.ts`, plus registry assembly in `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools` and `#invokeTool`.
4. Verified the always-on Night caller in `src/farmbench/engine/systems.ts#createAquacultureSystem`, `#standardSystemNames` (line 145) and `#createStandardSystems` (line 189).
5. Verified price authority: `fish-cents-per-lb` = 500 in `src/farmbench/catalog/provisional.ts` and low-confidence source entry in `src/farmbench/catalog/source-register.ts`; `#fishProvisionalPrice` resolves it.
6. Verified settlement and pricing helpers: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_MULTIPLIERS`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `#environmentalQualityBreakdown`.
7. Verified observation paths: `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` notices; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#salesAlertEnablingTool` and pond alerts at lines 1410-1433; `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES`, notice filter and `ponds` view at line 3610; `src/farmbench/engine/observe.ts#NoticeObservation`.
8. Verified absence seams by exhaustive grep: no dissolved-oxygen/aeration pond field, no fish disease state, no pond fire/spill path, no dedicated fish buyer gate, no fish catalog product, no `fish` market channel.

## Symbols verified (exact paths cited)

- `src/farmbench/engine/animal-enterprises.ts`: `#FishPondState`, `#AquacultureState`, `#POND_CAPITAL_CENTS_PER_ACRE`, `#FINGERLING_COST_CENTS`, `#FISH_FEED_CENTS_PER_FINGERLING`, `#FISH_GROWTH_DAYS`, `#FISH_LB_PER_FINGERLING`, `#FISH_CENTS_PER_LB`, `#FISH_PROVISIONAL_PRICE`, `#fishProvisionalPrice`, `#FISH_GRADE_MULTIPLIER`, `#FISH_GRADE_MULTIPLIERS`, `#FISH_GRADE_HEALTH_THRESHOLDS`, `#POND_CARE_COST_CENTS`, `#POND_MORTALITY_DISPOSAL_CENTS_PER_FISH`, `#POND_RESIDUE_LB_PER_FISH`, `#MAX_FISH_PONDS`, `#MAX_FINGERLINGS_PER_ACRE`, `#FISH_DAILY_MORTALITY_RATE`, `#POND_WATER_L_PER_ACRE_DAY`, `#buildFishPond`, `#stockFishPond`, `#careForFishPond`, `#pondActionInSeason`, `#pondDroughtSeverity`, `#pondWaterDeliveredL`, `#createFishHarvestWorkOrder`, `#advanceAquacultureNight`, `#fishGrade`, `#fishPondStatus`, `#harvestFishPond`, `#sellFish`, `#AnimalEnterpriseResult`.
- `src/farmbench/engine/lifecycle-chains.ts`: `#AQUACULTURE_SEASON_CHAIN`, `#POND_SEASON_START_DAY`, `#POND_SEASON_END_DAY`.
- `src/farmbench/engine/systems.ts`: `#createAquacultureSystem`, `#standardSystemNames`, `#createStandardSystems`.
- `src/farmbench/engine/market-sale-paths.ts`: `#settledLotPriceCents`, `#GRADE_MULTIPLIERS`.
- `src/farmbench/engine/apiary-quality.ts`: `#buyerChannelGate` (honey only).
- `src/farmbench/engine/lender.ts`: `#lienSaleGuard`.
- `src/farmbench/engine/labor.ts`: `#workerAvailable`; `src/farmbench/engine/weather.ts`: `#dailyWeather`; `src/farmbench/core/ids.ts`: `#uniqueNoticeId`.
- `src/farmbench/engine/ledger.ts`: `#postLedgerEntry`, `#accountBalanceCents`.
- `src/farmbench/engine/scoring.ts`: `#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `#environmentalQualityBreakdown`.
- `src/farmbench/engine/observe-alerts.ts`: `#noticeEnablingTool`, `#salesAlertEnablingTool`; `src/farmbench/engine/observe-views.ts`: `#MAX_OBSERVED_NOTICES`; `src/farmbench/engine/observe.ts`: `#NoticeObservation`.
- `src/farmbench/tools/registry/crop-animal-expansion.ts`: `#cropAnimalExpansionToolEntries`; `src/farmbench/tools/registry.ts`: `#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `#invokeTool`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`: `#isMappedLivestockProduct`, `#sellLivestockProduct`.
- `src/farmbench/catalog/schemas.ts`: `#ANIMAL_IDS`, `#ClosedAnimalIdSchema`; `src/farmbench/catalog/animals.ts`: `#parseAnimalCatalog`.

## Year-boundary and replay assertions (source-derived)

- `#advanceAquacultureNight` spreads `...pond` on return; no branch keys on year change, so `installedYearIndex`, `stockedYearIndex`, `stockedDay`, `growthDays`, `residueLb`, water stamps and the disposal debt survive day 365/730.
- `#pondActionInSeason` keeps carry-over harvests legal only when `stockedYearIndex < clock.yearIndex` and `clock.day < 60`; a fresh stock/harvest outside `[60,330]` is refused. No id or grade is laundered by rollover.
- `#harvestFishPond` uses `uniqueNoticeId` for `FISH-<pondId>-<yearIndex>-<day>`, marks the work order `complete`, and strips per-cycle fields while retaining `residueLb` and the structure. A second harvest with the same work order is refused `WORK_ORDER_NOT_ACTIVE`; a fresh work order on an unstocked pond is refused `POND_NOT_STOCKED`.
- `#sellFish` removes only consumed units, and duplicate sale beyond available quantity is refused `INSUFFICIENT_INVENTORY`; no double-remove path was found. Care is the only duplicate-charge seam (finding F-06).
- Pure deterministic functions (`#fishGrade`, `#fishPondStatus`, `#fishProvisionalPrice`, `#settledLotPriceCents`) plus the Night map imply identical state transitions for the same seed/clock; this is a structural argument, not a measured replay.

## What remains unverified

- No runtime proof that any public dispatcher call returns `OK`, that notice payloads actually reach the agent, or that NAV/cash figures match the source-derived arithmetic in gate 10.
- No measurement of drought severity for seeds 1/2/3 or under `realism_v1`; `dailyWeather` values were not evaluated.
- No confirmation of duplicate-tool invocation behavior at the runner layer; the care idempotency finding is based on the engine handler alone.
- The economic margin figures are arithmetic on published constants and provisional catalog price, not observed profits.
- Absent seams (oxygen, disease, pond-structure failure, fire/spill, dedicated fish buyer, dead-graded lot producer, public API export) are recorded as gaps, not inferred to exist.
