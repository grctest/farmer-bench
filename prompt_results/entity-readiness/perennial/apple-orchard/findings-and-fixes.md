# Findings and fixes - apple

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PA-01 | High | Four-year bearing horizon means no fruit sale inside a 365-day run. | Support multi-year attempts for blocks, or score the block explicitly as a capital asset. | Positive: a 4-year attempt sells fruit. Negative: a year-1 harvest refuses. |
| PA-02 | High | NAV uses the full-basis structure value while removal credits condition-scaled resale. | Align the removal credit with the NAV basis or publish both bases. | Positive: NAV before removal equals cash plus salvage after. Negative: no double credit. |
| PA-03 | Low | Documented age-based salvage does not exist in source. | Correct the documentation (no age term in `removeBlock`). | Positive: docs match code. Negative: an age-based expectation fails. |
| PA-04 | Low | No fixed-seed orchard economics lane. | Add one. | Positive: establishment cost is visible against terminal NAV. Negative: no fake harvest. |

## Not re-reported (resolved in current source)
P-01/P-02 (score validation and clamp) and P-03/P-04 (`crop_id` alias, owner-hour
disclosure) are resolved.
