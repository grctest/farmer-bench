# Findings and fixes - dry_bean_sclerotinia

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| DBS-01 | Low | Profile magnitudes are plan-derived estimates. | Tag provisional in the scouting readout. | Positive: label shown. Negative: treated as calibrated. |
| DBS-02 | Low | Degree-day band is advisory-only (V-03). | Consume it or keep it labelled advisory. | Positive: one label authority. Negative: mistaken for loss. |
| DBS-03 | Low | No fixed-seed sclerotinia economics lane. | Add a dry-bean-after-sunflower vs after-corn lens. | Positive: sunflower history loses more. Negative: corn history unchanged. |

## Not re-reported (resolved in current source)
`pestSettlementEconomics` reaches harvest, `pestObservationAlerts` publishes, and
`pestSettledValueFactor` applies the profile loss.
