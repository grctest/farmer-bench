# Findings and fixes - potato_pvy / potato_blackleg

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PP-01 | Low | Provisional profiles have no calibration evidence. | Keep `provisional: true` and disclose it on every surface. | Positive: label shown. Negative: treated as calibrated. |
| PP-02 | Medium | No persisted pressure channel carries PVY/blackleg into grade (disclaimed in the source comment). | Add a per-profile persisted pressure channel or keep them advisory-only everywhere. | Positive: a PVY-heavy lot grades lower. Negative: late blight's grade unchanged. |
| PP-03 | Low | Degree-day band is advisory-only (V-03). | Consume it or keep it labelled advisory. | Positive: one label authority. Negative: mistaken for loss. |

## Not re-reported (resolved in current source)
The shared pest settlement and alert paths are live; resistance compounds through
`resistanceFactorAfterSpray`.
