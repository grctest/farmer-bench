# Findings and fixes - weed-tool ladder and resistance

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| WR-01 | Medium | `projectResistanceTrajectory` has no production caller, so the published multi-season projection never reaches settlement or observation. | Wire it into the resistance alert/readout, or mark it test-only. | Positive: an agent sees a multi-season forecast. Negative: current-season settlement is unchanged. |
| WR-02 | Low | No fixed-seed resistance economics lane. | Add a same-mode-repeat vs rotate lens. | Positive: repeated same-mode passes lose efficacy. Negative: rotation keeps it. |
| WR-03 | Low | Resistance accrual magnitudes are provisional. | Tag them in the readout. | Positive: label shown. Negative: treated as calibrated. |

## Not re-reported (resolved in current source)
`resistanceFactorAfterSpray` has two live callers and `RESISTANCE_LIMIT` is
published; Night writers for carryover/seedbank and boundary validation are live.
