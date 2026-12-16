# Findings and fixes - cherry

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PC-01 | High | Five-year bearing horizon means no cherry sale inside a 365-day run. | Support multi-year attempts or score the block as a capital asset. | Positive: a 5-year attempt sells fruit. Negative: a year-1 harvest refuses. |
| PC-02 | High | NAV full-basis structure value vs condition-scaled removal resale (CH-06). | Align the bases or publish both. | Positive: NAV before removal equals cash plus salvage after. Negative: no double credit. |
| PC-03 | Low | No fixed-seed orchard economics lane. | Add one. | Positive: establishment cost visible. Negative: no fake harvest. |

## Not re-reported (resolved in current source)
CH-F1/F2 (score validation/clamp and the corrected no-age-adjustment description
with resale credit) and CH-F3/F4 (block view fields, `crop_id` alias) are resolved.
CH-06 is tracked above as PC-02.
