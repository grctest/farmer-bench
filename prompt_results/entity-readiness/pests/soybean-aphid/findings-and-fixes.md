# Findings and fixes - soybean_aphid

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| SA-01 | Low | Profile magnitudes are plan-derived estimates. | Tag provisional in the scouting readout. | Positive: label shown. Negative: treated as calibrated. |
| SA-02 | Low | Degree-day band is advisory-only (V-03). | Consume it in settlement or keep it labelled advisory. | Positive: one label authority. Negative: mistaken for loss. |
| SA-03 | Low | No fixed-seed aphid economics lane. | Add treated-vs-untreated and beneficials-vs-spray lenses. | Positive: beneficial release pays at high pressure. Negative: it does not at low pressure. |

## Not re-reported (resolved in current source)
The 'advisory-only' premise is stale: `pestObservationAlerts` publishes an
actionable spray alert, `pestSettlementEconomics` settles `pestLossBand` at
harvest, and `fieldMoaResistance` is the live resistance path.
