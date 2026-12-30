# Gate 3 — Progressive and bounded

**Verdict:** Partially functional (source-verified). Frost, heat, wet-harvest,
shatter and storage degradation all worsen monotonically with exposure under explicit
clamps and integer settlement; the zoned drought channel does not compound at all (F-01)
and sorghum has no disease curve (F-04).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `plant_field`, `harvest_field`, `manage_storage`, `get_field_status`, `get_inventory` |
| Registration / availability | `TOOL_REGISTRY`; `get_field_status` phase `*` |
| Handler | Agronomy tick; `applyHarvestCompletion`; `manage_storage` dry/aerate handlers |
| Engine mutation | `etDeficitYieldFactor` (`yield.ts:319`) floored at 0; `diseaseSeverityYieldFactor` (`:464`); `heatStressFactor` (`:114`); `frostStressFactor` (`:126`); `waterloggingStressFactor` (`:145`); `shatterLossFactor` (`timing-curves.ts:699`); `estimateFieldHarvestMoisturePct` (`harvest-moisture.ts:30`); `moistureCoupledHarvestLossPct` (`:378`); `grainNightShrinkLoss` (`drying.ts:803`); `grainGradeAfterStorageDays` (`crop-quality.ts:3022`); `mycotoxinRiskIndex` (`drying.ts:1422`) |
| Scheduler / Night caller | `agronomy.ts` daily quality product (`dailyQualityProduct`); Night `market-system.ts` shrink + `advanceWetHoldingClocks` (`storage-logistics.ts:959`); `siloHeatingRisk` (`:1202`) |
| Persisted state | `cumulativeQuality`, `qualityHistory`, `moisturePct`, `grade`, `storageQuality.storageLossPct`, `storageQuality.storedDay`, `lot.quantity` |
| Observation / alert | `crop:water_stress` (when `etDeficitFactor < 0.85`), `crop:frost` (≥20 % injury), `crop:standing_shatter` (≥5 %), `WET_HOLDING_LIMIT`, `SILO_HEATING`, `storage:aeration:<lot>` |
| Recovery action | `manage_storage dry_batch`/`aerate`, `harvest_field` before frost, `terminate_crop` |
| Buyer/disposal gate | `settledLotPriceCents`; `GRADE_DISCOUNTS` (`grade-discounts.ts`/`market-sale-paths.ts:408`) |
| Ledger/NAV | `postLedgerEntry` for seed/N/fuel/drying/fan; `computeNav` |
| Symbols | `dailyQualityProduct` (`phenology.ts`), `grainNightShrinkLoss`, `binMixingSpoilageShare` (`storage-logistics.ts:1380`), `binSpoilageLossBu` (`:1408`) |
| Evidence class | source-verified + source-derived (Ky arithmetic); no runtime probe |

## Boundedness checks

| Channel | Bound |
|---|---|
| ET-deficit Ky | `1 - Ky × (1 - ETa/ETm)` clamped to [0,1]; sorghum Ky 0.65 (whole-field) |
| Daily quality | geometric product of channels; `cumulativeQuality` continues degrading, never resets on its own |
| Night shrink | 1.25× multiplier for `storage_sensitive`; spoilage per Night bounded; `storageLossPct` clamp 0.95 |
| Grade aging | `effectiveDays = daysInStorage × 1.5` for `storage_sensitive`; `US No. 1 → US No. 2` at 60 effective days, `US No. 3` at 120, `sample` at 240 |
| Moisture | citrus/safe band 13–13.5 %; `> 13.5 %` holds the wet clock; elevator rejects `> 18 %` |
| Standing shatter | `standingShatterPct(daysStanding)` grows to 100 % bound |
| Drying | `estimateDrying` shrink uses dry-matter preservation; bushels rounded to integer after drying |

## Gap summary

- Zoned sorghum gets no Ky drought response (F-01).
- Sorghum has no pest/disease profile, so disease severity does not progress (F-04).
- `grainTestWeightBand` is clamped at 56 lb/bu, so test-weight degradation is not a progressive channel (F-06).
