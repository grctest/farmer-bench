# Findings and fixes - white_mould

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| WM-01 | Low | Profile magnitudes are plan-derived estimates. | Tag provisional in the scouting readout. | Positive: label shown. Negative: treated as calibrated. |
| WM-02 | Low | Degree-day band is advisory-only (V-03). | Consume it or keep it labelled advisory. | Positive: one label authority. Negative: mistaken for loss. |
| WM-03 | Low | No fixed-seed white-mould economics lane. | Add a treated-vs-untreated lens on a wet flowering season. | Positive: treatment pays under wetness. Negative: it does not when dry. |

## Not re-reported (resolved in current source)
`pestSettlementEconomics` reaches harvest and `pestObservationAlerts` publishes;
resistance compounds through `resistanceFactorAfterSpray`.
