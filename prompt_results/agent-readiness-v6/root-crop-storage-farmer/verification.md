# Verification — root-crop storage specialist (manual, source-only)

## Constraints honored

No bash/shell; no tests/lint/typecheck/`lat check`/scripts/providers; runtime **not** re-probed. Writes confined to `prompt_results/agent-readiness-v6/root-crop-storage-farmer/`.

## Run identity (planned, not executed)

Seed 1 · single-ruleset baseline · default opening farm state · 365-day horizon, in every stage header/matrix.

## Docs read

Root `README.md` + `CHANGELOG.md` in full. Direct `lat.md/*.md` inventoried by glob (prompt-named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` absent as direct files — same drift noted in the 22/23 audits). Read targeted sections of: `lat.md/crop-operations.md` (Hauling and storage, Quality grading incl. potato/beet bands), `lat.md/crops.md` (harvest/quality/rotation + Engine-authoritative settlement incl. root advisory note), `lat.md/marketing-channels.md` (root-aware redirect + elevator lines by grep), `lat.md/scheduler.md` (Work orders), `lat.md/simulation.md` (Phase clock, Tick ordering), `lat.md/state-seams.md` (Field and records), `lat.md/tool-plumbing.md` (head + Work-order variants). Catalog rows read directly: `catalog/data/crops/potato.json`, `sugar_beet.json` (full), `catalog/data/grain-handling.json` root profiles (lines 182–290), `catalog/data/markets/markets.json` channels, `catalog/data/products/seed.json` root seed rows, `catalog/data/products/soil_amendment.json` (22 audit). `plans/`/`deferred/` not read.

## Trace path executed

`TOOL_REGISTRY` → `storageToolEntries`/`operationsToolEntries`/`sellSpotToolEntries` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` (dispatcher.ts:967/1051) → handlers (`store_root_crop`, `build_root_storage`, `sell_spot`, `sell_direct` head) → engine (`harvestQualityOverlay`, `advanceStoredCropQuality`, `applyRootFrostExposure`, `sellSpotLot`, `settledLotPriceCents`, `gradeDiscountFromPriceCents`) → Night callers (agronomy night branch agronomy.ts:2090–2106; market-system root-skip) → observation (`observe.ts` rootHoldingAlerts spread line 408; `potatoStorageHoldingWindow` advisory in store result) → ledger/NAV (`fundRootStore` balanced posting; `scoring.ts#collectRawSums` inventory + structures buckets) → invariants (`invariants-sensing-marketing-water.ts#assertInventoryStorageQuality`: clamp enum, storability/sugar/tare unit intervals, holding temp/RH bounds).

## Symbols verified to exist

`crop-quality.ts#potatoBlightQuality/#potatoCureOutcome/#sugarBeetQuality/#harvestQualityOverlay/#advanceStoredCropQuality/#sugarBeetStorability/#rootHoldingDays/#rootFrostExposureLossPct/#applyRootFrostExposure/#harvestGradeForCrop`, `market-system.ts#createMarketSystem`, `registry/storage.ts#storageToolEntries` (+ file-local `findOrCreateRootStructure`), `registry/operations.ts#operationsToolEntries` (`build_root_storage`), `storage-logistics.ts#rootQuantityCwt/#rootOccupancyCwt/#rootStoreBuildQuoteCents/#fundRootStore/#binPrepSpoilageMultiplier/#consumeInventoryQuantity/#storageCapacityAvailable`, `catalog/data/grain-handling.json` root profiles, `markets-tool-sell-spot.ts#sellSpotToolEntries`, `markets.ts#sellSpotLot/#spotQuoteForLot/#marketPriceForLot/#marketPriceUnit`, `market-sale-paths.ts#settledLotPriceCents/#gradeDiscountFromPriceCents`, `crop-operations.ts#applyFieldOperationCompletion`, `harvest.ts#harvestToInventory` (via completion call site), `application-constraints.ts#checkApplicationLabel/#harvestAllowed/#carryoverPlantBackDays`, `drying.ts#safeStorageMoisture/#MAX_DRYING_AIR_TEMP_C/#mycotoxinRiskIndex`, `scoring.ts#scoreFarmRun/#computeDetailedNav`, `state/nav.ts#detailedNavSync`, `state/invariants.ts#assertStateInvariants`, `observe.ts#buildObservation`, `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `registry-types.ts#normalizeToolArgKeys`, `dispatcher.ts#invokeTool`. No prompt-named symbol missing. `clampHoldDays` consumer search: only registry write + state type + observation echo — no decay consumer (basis of F24-01 part (c)).

Live-caller checks: `advanceStoredCropQuality` ← agronomy night branch only (grep); market-system root skip verified at market-system.ts:491–499; `rootHoldingAlerts` ← observe.ts:408; `potatoBlightQuality` ← agronomy.ts:1628; `sugarBeetQuality` ← overlay only; `fundRootStore` ← both build paths.

## Prior-lead disposition

- F24-01 (historical High): structure/cost half **resolved** (auto-funded real structure, quote, cash + owner-hours); free-protection half remains → F24-01 (High, residual).
- "Resolved since audit: none": not adopted.

## Limitations

1. No runtime execution: F24-02's quadratic compounding is exact recurrence arithmetic over read source (nightly re-subtraction of an elapsed-scaled term from persisted values) — an impossibility-style derivation, not a probed run.
2. `sell_direct` pricing body traced at handler head + catalog channel rows + lat.md settlement description, not line-by-line; no finding rests on un-read lines. `sell_spot` handler traced through settlement construction (lines 425–714) at pricing-gate level.
3. `get_weather_forecast`/`get_profit_levers` verified for registration/read-only existence only.
4. Economics left Not established (no persona run).
