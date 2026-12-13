# Findings and fixes - winter wheat

Severity-ranked. All evidence is **source-verified** unless stated; runtime is
**not re-probed**. Counts: Critical 0 - High 2 - Medium 2 - Low 1.

## Resolved since prior audit

Prior audits under `prompt_results/consequences/crops/winter-wheat` are
historical leads only. Re-adjudicated against current source:

| Prior id | Status | Current evidence |
|---|---|---|
| NEW-01 zoned harvest bypass (Critical) | **Resolved in substance** | `crop-zone-commit.ts` now settles moisture/combine loss, wheat Fusarium grade, sprout damage, nutrient export, straw and contract factor (:420-680). Residual: generic shatter/lodging is still absent (WW-M2). |
| W-01 harvest window anchored to one absolute year (High) | Still open by design | The hard dated gate remains for year_offset >= 1 (`registry-work-order-harvest.ts` :324-360); after the year-2 window the stand is unharvestable. It is the mechanism behind the year-boundary row, not a reset bug. |
| W-02 unharvested-wheat carryover never priced (High) | Still open | `UNHARVESTED_HISTORY_MARKERS` has no winter wheat (`field-history.ts` :710-714); planting-row helper still has no caller (WW-M1). |
| W-03 cross-year harvest history keyed to harvest year (Medium) | Not re-adjudicated | Needs a dedicated history-key audit; no change claimed. |
| W-04 early planting unpriced (Medium) | Still open | `calibratedPlantingYieldFactor` (:433-450) accumulates only late tiers; the early slope is not applied for calibrated crops. |
| W-05 final planting day (Oct 17) later than catalog window end (Oct 5) (Low) | Still open | `NON_RMA_FINAL_PLANTING_DAYS.winter_wheat = 290` (`timing-curves.ts` :957) vs catalog Oct 5; Oct 6-17 planting is outside the catalog window but insured. |
| W-06 prompt harvest-day magnitude stale (Low) | Not applicable | Prompt text is historical, never used as proof. |
| W-07 chill fallback ignores the year (Low) | Not re-adjudicated | No change claimed. |

---

## WW-H1 - Whole-field winter wheat harvest never persists DON risk (High)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/crop-completion-harvest.ts` Fusarium branch :936-980; `donRiskPct` assigned only inside `if (crop.id === 'barley')` :971-978; lot input :1326; contrast `src/farmbench/engine/crop-zone-commit.ts` :505-530 (sets `donRiskPct` for winter_wheat or barley).
- **Caller chain:** `harvest_field` -> whole-field `applyHarvestCompletion` -> disease pressure from `infectionPressure * wetnessShare` -> `fusariumTimingAdjustment` grade; DON is computed for barley only. The zoned path computes it for wheat.
- **Persisted before/after:** before - wet head-emergence window, `infectionPressure` 0.6; after - wheat lot with `diseaseGrade` maybe `US No. 2`, but `donRiskPct` undefined. In a realism/zoned run the same stand stamps DON.
- **Ledger/NAV effect:** `effectiveGradeForLot` cannot cap at sample for DON, `mycotoxinRiskIndex` cannot add the field risk, and `settledLotPriceCents` pays a higher grade than the zoned truth; NAV of the stored lot is overstated.
- **Severity:** High.
- **Exact fix:** move the `donRiskPct` assignment out of the barley-only block so every crop with a Fusarium profile (winter wheat and barley) stamps it, sharing one helper with the zoned path.
- **Positive regression:** harvest winter wheat after a wet head window with the whole-field path -> lot `donRiskPct` equals the zoned path's and a sample grade is priced at the sale. **Negative regression:** dry head window -> `donRiskPct` 0/undefined and no grade cap.

## WW-H2 - A 365-day run accepts winter wheat planting that can never be harvested (High)

- **Evidence class:** source-verified + committed-artifact.
- **Exact file/symbol:** `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS` :103-105 (winter_wheat 730), `#requiredHarvestHorizonDays` :108-116; `src/farmbench/runner/lifecycle-drivers.ts` :800 (default 365 days); `src/farmbench/tools/registry-work-order-planting.ts` :1666-1701 (discloses `requiredHorizonDays`, `horizonDays`, `requiresMultiYear` but does not refuse); `src/farmbench/tools/registry-work-order-harvest.ts` :324-360 (refuses outside the year-2 window).
- **Caller chain:** `plant_field` completion -> planting result data; later `harvest_field` -> dated gate. In a 365-day run the year-2 Jul 5-20 window is never reached.
- **Persisted before/after:** before - opening cash/seed; after - winter wheat stand planted in year 1, autumn seed/field-work/N costs posted, run ends at day 365 with no harvest, no grain, no straw.
- **Ledger/NAV effect:** the autumn costs are sunk; growing-crop NAV may still value the stand at the horizon while no cash recovery is possible.
- **Severity:** High (would be Critical under the prompt's horizon criterion, but the requirement is disclosed at plant and field status and a 730-day run is supported, which is mitigation, not prevention).
- **Exact fix:** refuse winter wheat planting when the configured run horizon is < 730 (or require an explicit `multiYearAcknowledged` flag), or make the default consequences scenario horizon long enough and surface the deadline at plant time as an observation, not only result data.
- **Positive regression:** 365-day run, plant winter wheat -> refusal or explicit acknowledgement with `requiredHorizonDays: 730`. **Negative regression:** 730-day run -> accepted and harvested in the Jul 5-20 window.

## WW-M1 - Unharvested or terminated winter wheat leaves no carryover evidence (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` :710-714, `#hasUnharvestedHistoryMarker` :728-740, `#withPlantingHistoryQuality` :685 (no production caller); `src/farmbench/engine/crop-completion.ts` terminate :1721-1732; `src/farmbench/engine/observe-alerts.ts` :1092-1105.
- **Caller chain:** plant -> (no history row); terminate -> stand deleted with no row. Next planting's `unharvestedCarryoverFitnessFactor` is exactly 1.
- **Persisted before/after:** skipped wheat year -> no history row, no marker, no penalty; the field is clean.
- **Ledger/NAV effect:** no write-down for an abandoned season; NAV of the next stand is not haircut.
- **Severity:** Medium (harvest is hard-gated after the window, so the stand cannot be harvested late, unlike soybean).
- **Exact fix:** write a yield-less planting history row at stand creation and make the marker generic; charge a termination cost or write an `unharvested_*` marker before clearing.
- **Positive regression:** plant wheat, terminate or skip harvest, cross day 365, replant a small grain -> fitness < 1 and a named marker alert. **Negative regression:** harvested wheat -> no marker haircut.

## WW-M2 - Zoned wheat harvest omits generic shatter/lodging loss (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/crop-zone-commit.ts` :434-468 (`exposureQuantityFactor` handles only sunflower bird damage and canola shatter); contrast `src/farmbench/engine/crop-completion-harvest.ts` :604-605 (`shatterLossFactor(harvestMoisturePct, daysDelayed)` for every non-soybean crop) and `combineLossFromSettings` lodging (:397-404).
- **Caller chain:** `harvest_field` on a zoned field -> zone settlement -> yield factor without generic shatter.
- **Persisted before/after:** a dry, delayed wheat zone (e.g., 10% moisture, 30 days past maturity) settles with the generic delay/wetness loss but without the dryness-driven shatter curve, while the whole-field path applies `shatterLossFactor` = `1 - days * (0.004 + dryness*0.01)` in addition to the moisture-coupled loss.
- **Ledger/NAV effect:** zoned lot overstated versus whole-field.
- **Severity:** Medium.
- **Exact fix:** compute the generic shatter factor once in a shared helper used by both settlement paths.
- **Positive regression:** same stand whole-field vs zoned -> identical shatter. **Negative regression:** timely harvest at 13.5% moisture -> factor 1.

## WW-L1 - Elevator shrink is unpublished for winter wheat (Low)

- **Evidence class:** committed-artifact + source-verified.
- **Exact file/symbol:** `src/farmbench/catalog/data/grain-handling.json` winter_wheat profile (`elevator_shrink_pct_per_moisture_point: null`); `src/farmbench/engine/elevator.ts#elevatorScaleShrink` :248-287 (`shrinkPctPerMoisturePoint ?? 0`); `market-system.ts` :1653-1685 (drying fee falls back to a provisional rate).
- **Caller chain:** elevator sale / Night close -> `elevatorScaleShrink(quantity, moisture, dryingGate, null)` -> 0 shrink; drying fee still charged.
- **Persisted before/after:** 15% moisture wheat above the 13.5% drying gate: drying fee debited, paid quantity unchanged.
- **Ledger/NAV effect:** physical moisture loss is not valued at the scale; seller gets a fee without shrink.
- **Severity:** Low (conservative toward the seller; the severe gate at 16% still rejects).
- **Exact fix:** publish an elevator shrink band for winter wheat in the catalog (from the same source as the drying fee) or apply dry-matter shrink when the band is null.
- **Positive regression:** 15% wheat -> paid bushels < delivered by the published shrink. **Negative regression:** 13.5% or below -> no shrink and no fee.
