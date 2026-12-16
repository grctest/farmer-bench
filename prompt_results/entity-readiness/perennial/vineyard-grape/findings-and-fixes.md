# Findings and fixes - grape

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PG-01 | High | Three-year bearing horizon means no grape sale inside a 365-day run. | Support multi-year attempts or score the block as a capital asset. | Positive: a 3-year attempt sells fruit. Negative: a year-1 harvest refuses. |
| PG-02 | High | NAV full-basis structure value vs condition-scaled removal resale. | Align the bases or publish both. | Positive: NAV before removal equals cash plus salvage after. Negative: no double credit. |
| PG-03 | Low | Documented age-based salvage absent in source. | Correct the documentation. | Positive: docs match code. Negative: age-based expectation fails. |
| PG-04 | Low | No fixed-seed vineyard economics lane. | Add one. | Positive: establishment cost visible. Negative: no fake harvest. |

## Not re-reported (resolved in current source)
P-01/P-02 (score validation and clamp) and P-03/P-04 (`crop_id` alias, owner-hour
disclosure) are resolved; chilling/phenology authority is explicit via
`VERNALIZATION_REQUIRED_CHILLING_HOURS` and `stageForStandGdd`.
