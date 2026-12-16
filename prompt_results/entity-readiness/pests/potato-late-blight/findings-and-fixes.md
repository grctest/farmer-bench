# Findings and fixes - potato_late_blight

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PLB-01 | Low | Profile magnitudes are plan-derived estimates. | Tag provisional in the scouting readout. | Positive: label shown. Negative: treated as calibrated. |
| PLB-02 | Low | Degree-day band is advisory-only (V-03). | Consume it or keep it labelled advisory. | Positive: one label authority. Negative: mistaken for loss. |
| PLB-03 | Low | No fixed-seed blight economics lane. | Add a protectant-spray lens on a wet season. | Positive: spraying pays under high wetness. Negative: it does not in a dry season. |

## Not re-reported (resolved in current source)
`pestSettlementEconomics` reaches harvest, `pestObservationAlerts` publishes, and
`fieldMoaResistance` compounds resistance.
