# Findings and fixes - strawberry

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PS-01 | High | NAV full-basis structure value vs condition-scaled removal resale. | Align the bases or publish both. | Positive: NAV before removal equals cash plus salvage after. Negative: no double credit. |
| PS-02 | Medium | Yield/price are `FAST_BEARING_PERENNIAL_PROVISIONAL` with no calibration evidence. | Add a calibration band and evidence row for strawberry yield/price. | Positive: the value is banded. Negative: a low-confidence value cannot pass as calibrated. |
| PS-03 | Low | No fixed-seed strawberry economics lane. | Add one. | Positive: care cost vs fruit revenue is visible. Negative: no fake profit. |

## Not re-reported (resolved in current source)
ST-F1/F2 (score validation/clamp and no-age-adjustment description with resale
credit), ST-F3 (provisional tag carried to sale and disclosed), ST-F4 (`crop_id`
alias, owner-hour disclosure, frost cover) are resolved.
