# Findings and fixes - corn

All findings are source-verified. None was runtime-probed.

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| CR-01 | Low | Corn catalog provenance is `estimate`/`fs25_reference` at `confidence: low` for calendar, GDD, seeding, yield, economics and nitrogen (`src/farmbench/catalog/data/crops/corn.json`). | Keep the values provisional in the catalog and surface `provenance` in `get_crop_guide` output; no code change until a calibration source exists. | Positive: guide states the confidence. Negative: a report presents the magnitudes as calibrated. |
| CR-02 | Low | Nutrient uptake baseline is anchored at a 200 bu/ac corn reference (`src/farmbench/engine/nutrient-demand.ts#cropUptakeBaseline`) while the catalog ceiling is 220 bu/ac (`corn.json`). | Derive the reference yield from the crop row or document the chosen reference in the baseline table. | Positive: a 220 bu/ac lot exports at least the baseline removal. Negative: a 200 bu/ac lot is unchanged. |
| CR-03 | Low | `predictedFloweringDayFor` is a planting-day projection, not a weather-updated forecast. | Label it advisory at every render site and point at actual stage/GDD. | Positive: UI marks it advisory. Negative: an agent treats it as a forecast. |
| CR-04 | Low | The Sep 20-Nov 10 harvest window is advisory; out-of-window harvest books with a warning. | State the policy in `get_crop_guide`; no gate change (agent free will is intentional). | Positive: guide explains it. Negative: an agent assumes harvest is refused. |
| CR-05 | Medium | Economic viability is not established: no corn-only fixed-seed run is published; the reference year is unprofitable on all seeds. | Add a corn-only lane to the reference/lens harness and publish the delta. | Positive: careful corn arm clears input cost on the chosen seed. Negative: a neglect arm does not. |

## Explicitly not re-reported (resolved in current source)

- `waterStressKyDiagnostics` is live in observation/view/tool paths.
- Caller-controlled sale pricing is fixed by `settledLotPriceCents`.
- `MULCH_BONUS_CROPS` is consumed at harvest and grain handling resolves to corn's profile.
