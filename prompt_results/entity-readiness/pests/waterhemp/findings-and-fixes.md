# Findings and fixes - waterhemp

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| WH-01 | Low | Profile magnitudes are plan-derived estimates. | Tag provisional in the scouting readout. | Positive: label shown. Negative: treated as calibrated. |
| WH-02 | Low | Degree-day band is advisory-only (V-03). | Consume it or keep it labelled advisory. | Positive: one label authority. Negative: mistaken for loss. |
| WH-03 | Low | No fixed-seed weed economics lane. | Add a mechanical-vs-herbicide lens with resistance carryover. | Positive: the ladder choice changes net. Negative: a resistant pass is refused. |

## Not re-reported (resolved in current source)
The weed-ladder charge is priced and deduped; carryover plant-back refusal is live;
resistance compounding is live through `resistanceFactorAfterSpray`.
