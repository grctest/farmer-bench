# Findings and fixes - sorghum

Severity-ranked. All evidence is **source-verified** unless stated; runtime is
**not re-probed**. Counts: Critical 0 - High 1 - Medium 3 - Low 1.

## Resolved since prior audit

Prior audits under `prompt_results/consequences/crops/sorghum` are historical
leads only. Re-adjudicated against current source:

| Prior id | Status | Current evidence |
|---|---|---|
| S1 catalog water peak `boot` not in the Ky table (Low) | Still open by design | `WATER_STRESS_KY.sorghum` has only `overall`; `waterStressStageFor` deliberately maps every sorghum stage to `overall` (`yield.ts` :249-286). The catalog peak is documented but not stage-priced. |
| S2 legacy `waterStressFactor` exported beside the live Ky path (Low) | Still open (advisory) | `yield.ts#waterStressFactor` (:94-99) is explicitly marked advisory with no settlement caller. |
| NEW-01 heat dome kills sorghum on a single hot day (High) | **Resolved** | `HEAT_DOME_REQUIRED_HOT_DAYS = 5` (`events.ts` :536) and dome loss is gated by the crop's own minimum hot days (`crop-kill-gates.ts` :180-240), so a single hot day no longer applies dome loss. |

---

## SO-H1 - Unharvested or terminated sorghum leaves no carryover evidence (High)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` :710-714, `#hasUnharvestedHistoryMarker` :728-740, `#withPlantingHistoryQuality` :685 (no production caller), `#unharvestedCarryoverFitnessFactor` :766; `src/farmbench/engine/crop-completion.ts` :819 and terminate :1721-1732; `src/farmbench/engine/observe-alerts.ts` :1092-1105.
- **Caller chain:** plant completion -> `applyPlantCompletion` -> `unharvestedCarryoverFitnessFactor(field.fieldHistory, crop.id, yearIndex)`. History rows come only from harvest, so a skipped sorghum year has no row.
- **Persisted before/after:** before - sorghum stand year 1; after rollover - stand still present, history unchanged, fitness exactly 1, no alert; terminating deletes the stand for free.
- **Ledger/NAV effect:** no write-down for the abandoned season; next season's NAV is not haircut.
- **Severity:** High.
- **Exact fix:** write a yield-less planting history row at stand creation and make the marker generic (or add sorghum); charge a termination cost or stamp an `unharvested_*` marker before clearing; fix the alert to read the marker's crop id.
- **Positive regression:** plant sorghum, skip harvest, cross day 365, replant -> fitness <= 0.94 with a named marker alert. **Negative regression:** harvested sorghum -> no marker haircut.

## SO-M1 - Harvest window is advisory for sorghum (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `registry-work-order-harvest.ts` :324-360 (hard gate only dry_bean/sugar_beet/year_offset >= 1); `#createZonedHarvestWorkOrder` early return :262; `work-order-planning.ts#outsideCatalogWindowWarning` :265-289, called at :627.
- **Caller chain:** `harvest_field` -> whole-field creation; the Sep 15-Oct 31 window is never compared for sorghum.
- **Persisted before/after:** a mature stand harvested in November is accepted with shatter/sprout loss but no refusal or window deadline.
- **Ledger/NAV effect:** late loss is priced through `daysDelayed`, shatter and sprout, so the gap is the missing gate/alert.
- **Severity:** Medium.
- **Exact fix:** catalog-driven dated gate for every `date_range` crop, shared with the zoned path, plus a `harvest_window` deadline observation with `enablingTool: harvest_field`.
- **Positive regression:** book Nov 1 -> `OUTSIDE_HARVEST_WINDOW`. **Negative regression:** Oct 1 -> accepted, no warning.

## SO-M2 - Sorghum spot market base (500 c/bu) disagrees with the catalog reference (450 c/bu) (Medium)

- **Evidence class:** committed-artifact + source-verified.
- **Exact file/symbol:** `src/farmbench/engine/markets.ts#MARKET_PROFILES.sorghum.basePriceCents` :371-375 (500); `src/farmbench/catalog/data/crops/sorghum.json` `base_price.amount_cents` (450); `market-sale-paths.ts#settledLotPriceCents` :560-640 (positive market price wins over the lot base).
- **Caller chain:** harvest lot carries 450 as its base; sale passes the market quote 500; `settledLotPriceCents` uses 500.
- **Persisted before/after:** same lot, quoted 500 instead of the catalog 450.
- **Ledger/NAV effect:** +50 c/bu (about 11%) on every sorghum sale versus the catalog reference; NAV and benchmark margins shift.
- **Severity:** Medium.
- **Exact fix:** one authority - either align `MARKET_PROFILES.sorghum` to the catalog reference or update the catalog (with provenance) to the market baseline; do not keep two numbers.
- **Positive regression:** spot sorghum quote equals the catalog reference used by the lot. **Negative regression:** corn (460) and sorghum never share a price row.

## SO-M3 - Zoned sorghum harvest omits the generic shatter curve (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `crop-zone-commit.ts` :434-468 (exposure loss only sunflower/canola); contrast `crop-completion-harvest.ts` :604-605 (`shatterLossFactor` for non-soybean).
- **Caller chain:** `harvest_field` on a zoned field -> zone settlement.
- **Persisted before/after:** a dry, delayed sorghum zone settles with moisture-coupled delay loss but without the dryness-driven shatter curve used by the whole-field path.
- **Ledger/NAV effect:** zoned lot overstated.
- **Severity:** Medium.
- **Exact fix:** one shared shatter helper used by both settlement paths.
- **Positive regression:** same stand whole-field vs zoned -> identical shatter. **Negative regression:** timely 13% harvest -> factor 1.

## SO-L1 - Elevator shrink unpublished for sorghum (Low)

- **Evidence class:** committed-artifact + source-verified.
- **Exact file/symbol:** `catalog/data/grain-handling.json` sorghum profile (`elevator_shrink_pct_per_moisture_point: null`); `elevator.ts#elevatorScaleShrink` :248-287 (`?? 0`); `market-system.ts` :1653-1685 (drying fee falls back to a provisional rate).
- **Caller chain:** elevator sale -> shrink 0, drying fee charged.
- **Persisted before/after:** 17% sorghum above the 14% gate: fee debited, paid quantity unchanged.
- **Ledger/NAV effect:** moisture loss not valued at the scale.
- **Severity:** Low (conservative to the seller; 18% severe gate still rejects).
- **Exact fix:** publish a sorghum shrink band or apply dry-matter shrink when null.
- **Positive regression:** 17% lot -> paid bushels < delivered. **Negative:** <=14% -> no fee/shrink.
