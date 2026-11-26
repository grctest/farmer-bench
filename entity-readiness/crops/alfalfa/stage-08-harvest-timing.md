# Stage 8 — Harvest timing: right, too early, too late

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✗ · Settled ✓ · Repeatable ✓ → **Partially functional** (ALF-01, ALF-06).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/crop-operations.md#Valuation and moisture`, `lat.md/weather.md` are **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Four cuts published in catalog (`months:[5,6,8,9]`) and realized as 4 per-cut yield divisions | `catalog/data/crops/alfalfa.json:36-39`; `crop-completion.ts:631-637` | source-verified | Exposed / Effective |
| `alfalfaForageQuality` degrades with delayed cutting (0.008/day beyond 3 days), stand age and rain | `engine/crop-quality.ts#alfalfaForageQuality:305-327`; `harvestQualityOverlay:439-452` | source-verified | Effective (delay/age) |
| Late cut also reduces feed value via `forageMaturityFeedFactor` (0.02/day penalty, age factor) | `engine/crop-quality.ts#forageMaturityFeedFactor:760-778`; `crop-completion.ts:1111-1117` | source-verified | Effective |
| `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents` exist and are wired for grain/oilseed | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#moistureCoupledHarvestLossPct:342`; `engine/harvest.ts#drydownMoisture:91`, `#moistureDiscountCents:136`; `crop-completion.ts:831-872` | source-verified | Effective (grain only) |
| **`estimateHarvestMoisture` returns `null` for `handling_class:'hay'`, so alfalfa crop cuts get zero moisture loss, zero discount and no severe-moisture rejection** | `engine/crop-completion.ts#estimateHarvestMoisture:367-388` (guard at `:374-379`); `catalog/data/grain-handling.json:204-223` | source-verified | **Effective ✗** (ALF-01) |
| **`rainDamagePct` is never passed by `harvestQualityOverlay`, so rain on a standing cut cannot downgrade the crop-lot grade** | `engine/crop-quality.ts#alfalfaForageQuality:309`, caller `:441-445` | source-verified | **Effective ✗** (ALF-06) |
| Cure-window 3-day forecast is visible only in `manage_forage status` (`cureAdvice`), not in `get_field_status` for a crop stand | `tools/registry-work-order-forage.ts:109-124`; `engine/forage.ts#forageCutWindow:583` | source-verified | Observable (partial) |

## Full trace

- **Public tool/action + schema.** `harvest_field` (`field_work`, M/A/E, `fieldId`, `acres`, `headerId`, `maturityAtCut`, `frostOverride`, `forecastMinC`, `trafficOverride`, combine-setting keys); `manage_forage action:'status'`; `get_field_status`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; `harvest_field` requires a mature stand at handler time (`registry-work-order-harvest.ts:65-71`) with no hidden state; `maybeActivateCropWorkOrder` binds resources.
- **Handler.** `createHarvestWorkOrder` (`registry-work-order-harvest.ts:32`) enforces maturity, trafficability, unpriced-crop, pending-order, header, frost gates, then creates/activates the order.
- **Engine mutation.** `applyCropWorkOrderCompletion` computes `daysDelayed` (`crop-completion.ts:838`), `harvestLossPct` (`:841-852`), `quality = harvestQualityOverlay` (`:905`), `forageFactor` (`:1111`), `settledValueFactor` (`:1138-1147`), `harvestToInventory` lot (`:1152-1238`).
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` executes harvest; `forage.ts#advanceForageNight` nightly cures windrows (`labor-system.ts:597`).
- **Persisted state and invariants.** Lot `grade`, `valueCentsPerUnit`, `moisturePct` (null for alfalfa), `harvestReport.forageFeedFactor`, `storageQuality`; `stand` resets to `planted` for perennials (`crop-completion.ts:1262-1283`).
- **Observation/alert.** `harvestReport` surfaced on lot/observation; `saleableLots` preview includes `moisturePct`, `gradeDiscountRate`, `spotQuoteCentsPerUnit`, `enablingTool:'sell_spot'` (`observe-views.ts:352-407`); `FROST_RISK`, `CROP_NOT_MATURE`, `DELIVERY_DEFERRED`.
- **Ledger/NAV settlement.** `settledLotPriceCents` (`market-sale-paths.ts:108-182`) applies grade to the engine quote; `sellSpotLot` posts cash and decrements the lot (`markets.ts#sellSpotLot:654`).
- **Source symbols.** `catalog/data/grain-handling.json:204-223`; `engine/crop-completion.ts#estimateHarvestMoisture:367`, `:838`, `:905`, `:1152`; `engine/crop-quality.ts#alfalfaForageQuality:305`, `#forageMaturityFeedFactor:760`; `engine/forage.ts#forageCutWindow:583`.

## Defects

ALF-01 (High), ALF-06 (High). Delay/age economics are live; the advertised hay moisture window and rain-on-hay downgrade are not consumed by the graded crop-harvest lot.
