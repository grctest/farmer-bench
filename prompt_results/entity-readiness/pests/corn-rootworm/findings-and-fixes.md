# Findings and fixes - corn_rootworm

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| CRW-01 | Low | Profile magnitudes are plan-derived estimates. | Tag them provisional in the scouting readout. | Positive: label shown. Negative: treated as calibrated. |
| CRW-02 | Low | Degree-day band is advisory-only (V-03). | Either consume it in settlement or keep it labelled advisory everywhere. | Positive: one label authority. Negative: an agent mistakes it for loss. |
| CRW-03 | Low | No fixed-seed pest economics lane. | Add a corn rootworm lens: treated vs untreated. | Positive: treatment pays when pressure is high. Negative: it does not at low pressure. |

## Not re-reported (resolved in current source)
`pestAdvisoryPressure` and `pestSettledValueFactor` are named authorities with live
callers; `pestCropValueCentsPerAcre` is reused at settlement; the profile loss
reaches the lot grade.
