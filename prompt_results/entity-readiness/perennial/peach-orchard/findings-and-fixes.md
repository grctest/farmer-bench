# Findings and fixes - peach

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PP-01 | High | Three-year bearing horizon means no peach sale inside a 365-day run. | Support multi-year attempts or score the block as a capital asset. | Positive: a 3-year attempt sells fruit. Negative: a year-1 harvest refuses. |
| PP-02 | High | NAV full-basis structure value vs condition-scaled removal resale. | Align the bases or publish both. | Positive: NAV before removal equals cash plus salvage after. Negative: no double credit. |
| PP-03 | Low | Documented age-based salvage absent in source. | Correct the documentation. | Positive: docs match code. Negative: an age-based expectation fails. |
| PP-04 | Low | No fixed-seed orchard economics lane. | Add one. | Positive: establishment cost visible. Negative: no fake harvest. |

## Not re-reported (resolved in current source)
P-01/P-02 and P-03/P-04 are resolved; tender-crop frost exposure is published
through `FROST_TENDER_CROPS` and `frostHarvestGateForField`.
