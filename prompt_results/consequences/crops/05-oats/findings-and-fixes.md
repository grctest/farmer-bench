# Findings and fixes - oats

Severity-ranked. All evidence is **source-verified** unless stated; runtime is
**not re-probed**. Counts: Critical 0 - High 1 - Medium 3 - Low 2.

## Resolved since prior audit

Prior audits under `prompt_results/consequences/crops/oats` are historical
leads only. Re-adjudicated against current source:

| Prior id | Status | Current evidence |
|---|---|---|
| O-01 unharvested-oats carryover never priced (High) | Still open | `UNHARVESTED_HISTORY_MARKERS` has no oats (`field-history.ts` :710-714); `withPlantingHistoryQuality` has no caller (OO-H1). |
| O-02 fractional seed rate on odd acres rejected (Medium) | Still open | `registry-work-order-planting.ts` :918-940 still requires a safe-integer `seedUnits`; 2.5 bu/ac x odd acres is fractional. |
| O-03 no harvest-window gate (Medium -> Low previously) | Still open | The dated gate still excludes oats (`registry-work-order-harvest.ts` :324-360). Kept at Medium here because no harvest-window deadline alert exists and the zoned path has no window signal (OO-M1). |
| O-04 early planting unpriced (Medium) | Still open | `calibratedPlantingYieldFactor` accumulates only late tiers (`timing-curves.ts` :433-450). |
| O-05 final planting day Apr 30 later than catalog Apr 25 (Low) | Still open | `NON_RMA_FINAL_PLANTING_DAYS.oats = 120` (:959) vs catalog Apr 25. |
| O-06 oats shares the spring-grain calibrated optimum (Low) | Still open | `CALIBRATED_PLANTING_WINDOWS.spring_grain` optimum Apr 1-25 vs catalog optimum Apr 1-15. |
| O-07 test-weight/moisture risk advisory until a lot exists (Low) | Corrected previously | Current view derives test weight and shatter from the stand (`observe-views.ts` :2502); no re-rank claimed. |
| NEW-01 replant window outlives final planting day (Medium) | Still open | `REPLANT_TRIGGERS.oats.deadlineDay = 130` vs final planting day 120; a recommended replant after Apr 30 loses insurance coverage (0.7 factor). |

---

## OO-H1 - Unharvested or terminated oats leaves no carryover evidence (High)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` :710-714, `#hasUnharvestedHistoryMarker` :728-740, `#withPlantingHistoryQuality` :685 (no production caller), `#unharvestedCarryoverFitnessFactor` :766; `src/farmbench/engine/crop-completion.ts` :819 (live factor) and terminate :1721-1732; `src/farmbench/engine/observe-alerts.ts` :1092-1105.
- **Caller chain:** plant completion -> `applyPlantCompletion` -> `unharvestedCarryoverFitnessFactor(field.fieldHistory, crop.id, yearIndex)`. History rows come only from harvest, so a skipped oats year has no row.
- **Persisted before/after:** before - oats stand year 1; after rollover - stand still present, history unchanged, fitness exactly 1, no alert; terminating deletes the stand for free.
- **Ledger/NAV effect:** no write-down for the abandoned season; next season's NAV is not haircut.
- **Severity:** High.
- **Exact fix:** write a yield-less planting history row at stand creation and make the marker generic (or add oats); charge a termination cost or stamp an `unharvested_*` marker before clearing; fix the alert to read the marker's crop id.
- **Positive regression:** plant oats, skip harvest, cross day 365, replant -> fitness <= 0.94 with a named marker alert. **Negative regression:** harvested oats -> no marker haircut.

## OO-M1 - Harvest window is advisory for oats (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `registry-work-order-harvest.ts` :324-360 (hard gate only dry_bean/sugar_beet/year_offset >= 1); `#createZonedHarvestWorkOrder` early return :262; `work-order-planning.ts#outsideCatalogWindowWarning` :265-289, called at :627.
- **Caller chain:** `harvest_field` -> whole-field creation; the Jul 5-25 window is never compared for oats.
- **Persisted before/after:** mature oats stand day 200 (after Jul 25) is harvested with shatter/sprout loss but no refusal or window deadline.
- **Ledger/NAV effect:** late loss is priced through `daysDelayed`, shatter and sprout, so the gap is the missing gate/alert rather than zero pricing.
- **Severity:** Medium.
- **Exact fix:** make the dated gate catalog-driven for every `date_range` crop, share it with the zoned path, and emit a `harvest_window` deadline observation with `enablingTool: harvest_field`.
- **Positive regression:** book on Jul 26 -> `OUTSIDE_HARVEST_WINDOW`; **negative:** Jul 10 -> accepted with no warning.

## OO-M2 - Field Fusarium/DON truth never reaches an oats lot (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `crop-completion-harvest.ts` Fusarium branch is limited to winter_wheat/barley (:936-980) and the corn/soybean disease branch (:1005-1025); `crop-quality.ts#cropQualityRefusal` covers only dry_bean and barley (:2260-2360); `drying.ts#effectiveGradeForLot` reads `donRiskPct` when present.
- **Caller chain:** oats harvest -> no DON stamp -> sale refusal has no oats DON rule; only the storage mycotoxin index (moisture/temp/hours) can cap grade.
- **Persisted before/after:** wet head-emergence oats harvest with `infectionPressure` 0.6; lot `donRiskPct` undefined; a storage mould index below 50 leaves the grade uncapped.
- **Ledger/NAV effect:** a DON-suspect oats lot can be valued above its physiological risk.
- **Severity:** Medium.
- **Exact fix:** extend the Fusarium harvest block to oats (same helper as wheat/barley) and add an oats DON refusal row.
- **Positive regression:** wet head window -> lot DON risk stamped and sample grade at sale. **Negative:** dry window -> no cap.

## OO-M3 - Zoned oats harvest omits the generic shatter curve (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `crop-zone-commit.ts` :434-468 (exposure loss only sunflower/canola); contrast `crop-completion-harvest.ts` :604-605 (`shatterLossFactor` for non-soybean) and lodging via combine settings.
- **Caller chain:** `harvest_field` on a zoned field -> zone settlement.
- **Persisted before/after:** dry, delayed oats zone settles with moisture-coupled delay loss but no dryness-driven shatter, while the whole-field path adds it.
- **Ledger/NAV effect:** zoned lot overstated.
- **Severity:** Medium.
- **Exact fix:** one shared shatter helper used by both settlement paths.
- **Positive regression:** same stand whole-field vs zoned -> identical shatter. **Negative:** timely 13% harvest -> factor 1.

## OO-L1 - Elevator shrink unpublished for oats (Low)

- **Evidence class:** committed-artifact + source-verified.
- **Exact file/symbol:** `catalog/data/grain-handling.json` oats profile (`elevator_shrink_pct_per_moisture_point: null`); `elevator.ts#elevatorScaleShrink` :248-287 (`?? 0`); `market-system.ts` :1653-1685 (drying fee falls back to a provisional rate).
- **Caller chain:** elevator sale -> shrink 0, drying fee charged.
- **Persisted before/after:** 15% oats above the 13% gate: fee debited, paid quantity unchanged.
- **Ledger/NAV effect:** moisture loss not valued at the scale.
- **Severity:** Low (conservative to the seller; 16% severe gate still rejects).
- **Exact fix:** publish an oats shrink band or apply dry-matter shrink when null.
- **Positive regression:** 15% lot -> paid bushels < delivered. **Negative:** <=13% -> no fee/shrink.

## OO-L2 - Oats spot market base (350 c/bu) disagrees with the catalog reference (400 c/bu) (Low)

- **Evidence class:** committed-artifact + source-verified.
- **Exact file/symbol:** `src/farmbench/engine/markets.ts#MARKET_PROFILES.oats.basePriceCents` :360-365 (350); `src/farmbench/catalog/data/crops/oats.json` `base_price.amount_cents` (400); `market-sale-paths.ts#settledLotPriceCents` :560-640 (positive market price wins over the lot base).
- **Caller chain:** harvest lot carries 400 as its base; sale passes the default market quote 350 (the runner calls `createMarketState()` with no catalog override); settlement uses 350.
- **Persisted before/after:** same oats lot quoted 350 instead of the catalog 400.
- **Ledger/NAV effect:** -50 c/bu (about 12.5%) on every oats sale versus the catalog reference; NAV and benchmark margins shift.
- **Severity:** Low (favors the buyer, but the crop is low-value and both numbers are provisional).
- **Exact fix:** one authority - align `MARKET_PROFILES.oats` to the catalog reference or update the catalog with provenance.
- **Positive regression:** spot oats quote equals the catalog reference used by the lot. **Negative regression:** wheat and oats never share a price row.
