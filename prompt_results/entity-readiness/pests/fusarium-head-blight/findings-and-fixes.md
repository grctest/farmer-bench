# Findings and fixes - fusarium_head_blight

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| FH-01 | Low | Profile magnitudes are plan-derived estimates. | Tag provisional in the scouting readout. | Positive: label shown. Negative: treated as calibrated. |
| FH-02 | Low | Degree-day band is advisory-only (V-03). | Consume it or keep it labelled advisory. | Positive: one label authority. Negative: mistaken for loss. |
| FH-03 | Low | No fixed-seed FHB economics lane. | Add a Feekes-timed fungicide lens on a wet flowering season. | Positive: timely spray pays. Negative: a mistimed spray does not. |

## Not re-reported (resolved in current source)
`pestSettlementEconomics` reaches harvest, `pestObservationAlerts` publishes, and
`fieldMoaResistance` compounds resistance.
