# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `store_root_crop` (phase M/A/E) accepts a potato lot, optional `structureId`, `temperatureC`/`relativeHumidityPct`, `clampCondition` (warm/wet/frozen), `clampHoldDays` (10–30, default = lot `curingDays`) and `ventilationOn`; catalog safe band 4–10 °C, 90–95% RH; `potatoHoldingProfile().windowDays` = 11 days | `src/farmbench/tools/registry/storage.ts:3056-3400`; `src/farmbench/engine/crop-quality.ts#potatoHoldingProfile:2616`, `#rootHoldingDays:383` | source-verified |
| Reachable | Root-crop gate (`handling_class === 'root'` and `root_crop` flag), root weight unit check (`cwt`/`t`/`short_ton`), curing/storability presence check, structure capacity (cwt) and `clampHoldDays` 10–30 validation; out-of-band requests are refused (no silent accept) | `src/farmbench/tools/registry/storage.ts:3130-3260` | source-verified |
| Executed | Night decay: `advanceStoredCropQuality` is called from the agronomy Night pass (single writer for root lots; `market-system.ts` explicitly skips root weight units). It applies `idealMonthlyLoss = clamp((1−storability)*30, 0.01, 0.12)`, `cellarMultiplier`, `clampMultiplier`, structure-condition and ventilation factors, plus bruise floor; regrades the lot via `regradedRootGrade` | `src/farmbench/engine/agronomy.ts:2401`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:1319`; `src/farmbench/engine/market-system.ts:628-635` | source-verified |
| Effective | Storability 0.45–0.95 and 1–12%/30-day loss are set at harvest (`potatoCureOutcome`), persisted on the lot and drive nightly shrink and grade; consistent with the 7–14 day holding window (11-day derived window) | `src/farmbench/engine/crop-quality.ts:161-225,1319` | source-verified |
| Effective | Warm/wet holding raises `potatoCellarRotSharePct` and `rootCellarConditionMultiplier`; `rootStorageSettlementDock` caps the payable by `max(storageLossPct, clampDock + rotShare)` so spoilage reaches the sale price even before a Night pass | `src/farmbench/engine/crop-quality.ts#potatoCellarRotSharePct:1292`, `#rootCellarConditionMultiplier:1245`; `src/farmbench/engine/market-sale-paths.ts#rootStorageSettlementDock:201` | source-verified |
| Observable | `get_storage_status` publishes the potato holding window (`potatoStorageHoldingWindow`), cellar conditions and rot alert; `get_observation` includes `cropQualityOutlook` (`potatoCellarRotSharePct`, grade decision, holding window) | `src/farmbench/tools/registry/storage.ts:268`; `src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay` | source-verified |
| Effective | `binMixingSpoilageShare` / `siloHeatingRisk` do not apply to root lots: grain-bin mixing/aeration is skipped for root weight units | `src/farmbench/engine/market-system.ts:628-635`; `src/farmbench/engine/drying.ts:729` | source-verified |

## Trace notes

- **Cure is not a temporal clock.** `potatoCureOutcome` computes `curingDays` from the harvest soil temperature (5/8/14/21) and stamps it on the lot; `store_root_crop` uses it only as the default `clampHoldDays`. There is no cure-phase day counter that grades the lot after 10–14 days at 13–16 °C. (The prompt already records this caveat.)
- **Curing at 13–16 °C is penalized (F-02).** `rootCellarConditionMultiplier` computes `warm = max(0, temp − 10) × 0.12`; `potatoCellarRotSharePct` computes `warm = clamp((temp − 10) × 6, 0, 40)` and multiplies by `elapsedDays / windowDays`. A 12-day cure at 14 °C produces a rot share of ≈ `(3+24) × 12/11 ≈ 29%` (and at 16 °C ≈ 43%), which flows into `rootStorageSettlementDock` and caps the payable. Following the textbook cure temperature is economically punitive.
- The catalog's own handling notes say "Cure wounds at 10-15 C and 95% RH for 10-14 days", which is also above 10 °C and therefore penalized.
- Every stored root lot also accrues a base 3×timeFactor share after any elapsed time (e.g. 3% at the 11-day window), even at ideal 7 °C.
- Spoilage-to-price is real: nightly shrink reduces `valueCents`, `storageLossPct`/`cellarRotPct` cap the settlement price, and regrading downgrades the lot.

## Relevant findings

- F-02 (High): 13–16 °C cure (and the catalog 10–15 °C cure) is treated as warm storage by the only cellar-temperature penalty, and there is no temporal cure clock.
- F-07 (Low): cure temperature spec drift (10–15 °C catalog vs 13–16 °C prompt) with no structured cure band.
