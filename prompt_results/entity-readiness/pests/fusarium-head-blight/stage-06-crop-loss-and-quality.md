# Stage 6 — Crop loss and quality

**Verdict: partially functional.** Evidence: **source-verified**.
Finding: FH-01 (High).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E | Harvest work-order tools + `harvestToInventory` lot mint | source-verified |
| R | Completed mature stand reaches `applyHarvestCompletion` or `settleZonedHarvest` | source-verified |
| X | `fusariumTimingAdjustment` + `diseaseFactor` + `worstGrade` applied | source-verified |
| F | ≥0.5 pressure → sample grade, value 0.55-0.7; ≥0.25 → US No. 3, 0.88 | source-verified |
| O | `donRiskPct`/`fusariumRejected` on lot; `mycotoxinRiskIndex` readout | source-verified |
| S | Grade/value persisted on lot; sale outlets use `effectiveGradeForLot` | source-verified |

## Complete trace

- **Public tool/action and schema:** `harvest_field`, `settle_elevator`,
  `sell_spot`, `sell_direct`, `haul_load`; generated/domain schemas ignore caller
  grade/price keys (`markets.ts#IGNORED_SALE_PRICE_ARGS`).
- **Registration/availability:** registered once in `field-work`/`markets`;
  phase `M/A/E`; sale tools available once a lot exists.
- **Handler:** whole-field `applyHarvestCompletion` (`crop-completion-harvest.ts:1121-1164,1348-1574`);
  zoned `settleZonedHarvest` (`crop-zone-commit.ts:473-499,1108-1229`).
- **Engine mutation:** `diseaseFactor` multiplies `settledValueFactor`;
  `diseaseGrade` feeds `combinedGrade` → `worstGrade(...)` → lot grade;
  `donRiskPct` (barley) flows to the lot and to the storage-quality ladder.
- **Scheduler/Night caller:** `applyHarvestCompletion` on order completion;
  `applyZoneDECommit` for zoned D/E; Night `advanceStoredCropQuality` regrades
  wet barley; `market-system`/`finance` settle sales and NAV.
- **Persisted state/invariants:** `donRiskPct` 0..100
  (`state/invariants-foundation.ts:142`); lot quantity/value finite checked by
  foundation invariants; harvest summary reconciles revenue/cost/net.
- **Observation/alert:** `buildSalesObservationSlices` publishes
  `mycotoxinRiskIndex = mycotoxinRiskIndex(moisture, temp, hours,{donRiskPct})`
  (`observe-views.ts:1301-1341`), and sale detail exposes the DON haircut.
- **Ledger/NAV settlement:** `market-sale-paths.ts#settledLotPriceCents`
  pays the lower of booked value and grade-adjusted quote;
  `markets.ts#effectiveGradeForLot:865` returns `sample` for a refused/DON lot
  at every outlet.

## Entity loss check

A severe unsprayed FHB outbreak on either host produces `diseasePressure ≥ 0.5`,
which `fusariumTimingAdjustment` maps to grade `sample` and value factor
0.55-0.70 — a visible grade and bushel-value loss beyond the profile's published
0.3 maximum loss band. In-season `fieldPestQuality` also divides quality by
`1 + 0.5 × infectionPressure`, compounding into `stand.cumulativeQuality` and
therefore into `harvestedYieldPerAcre` and test weight. So the loss is settled,
not merely reported, and every sale outlet shares the grade gate.

## Gap: the DON stamp on winter wheat (FH-01, High)

- Whole-field path: `crop-completion-harvest.ts:1158-1164` stamps `donRiskPct`
  and `fusariumRejected` **only when `crop.id === 'barley'`**. A winter-wheat
  lot with severe FHB gets the lower grade/value from `fusariumTimingAdjustment`
  but **no `donRiskPct`**, so `drying.ts#mycotoxinRiskIndex` and
  `crop-quality.ts#donAdjustedMycotoxinRisk` cannot see the field DON risk and
  a cool dry bin reports a clean mycotoxin index.
- Zoned path: `crop-zone-commit.ts:498-499` stamps `donRiskPct` for
  **both** `winter_wheat` and `barley` whenever `diseasePressure > 0`.
- Consequence: the same field's FHB DON consequence depends on which harvest
  settlement path resolves — an inconsistent, host-dependent gap on the
  primary FHB host. Exact fix and regression scenarios in
  `findings-and-fixes.md#FH-01`.
