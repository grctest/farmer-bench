# Findings and fixes - gray_leaf_spot

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| GLS-01 | Low | Profile magnitudes are plan-derived estimates. | Tag provisional in the scouting readout. | Positive: label shown. Negative: treated as calibrated. |
| GLS-02 | Low | Degree-day band is advisory-only (V-03). | Consume it or keep it labelled advisory. | Positive: one label authority. Negative: mistaken for loss. |
| GLS-03 | Low | No fixed-seed GLS economics lane. | Add a fungicide-treated vs untreated lens. | Positive: treatment pays at high wetness. Negative: it does not when dry. |

## Not re-reported (resolved in current source)
`pestSettlementEconomics` reaches harvest, `pestObservationAlerts` publishes, and
`fieldMoaResistance` is the live same-mode resistance path.
