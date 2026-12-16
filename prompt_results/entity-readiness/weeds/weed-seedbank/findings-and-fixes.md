# Findings and fixes - weed seedbank

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| WS-01 | by-design | `projectWeedSeedbank` is advisory-only and never settles. | None; keep it labelled advisory on every reader. | Positive: label present. Negative: an agent treats it as a loss. |
| WS-02 | Low | No fixed-seed weed economics lane. | Add a seedbank trajectory lens over two seasons. | Positive: a controlled arm lowers the bank. Negative: neglect raises it. |
| WS-03 | Low | Escaped-weed growth (0.06/day) is a single constant, not pressure-driven. | Consider scaling by actual escaped population or document the fixed rate. | Positive: worse escapes grow faster. Negative: a clean field unchanged. |

## Not re-reported (resolved in current source)
`projectWeedSeedbank` is a live advisory reader (not dead); `advanceWeedSeedbank`
has a Night writer and bounds; `resistanceFactorAfterSpray` has production callers.
