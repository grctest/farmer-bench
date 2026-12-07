# Gate 2 — Immediate and stateful (barley)

Verdict: **Passed (source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest. |
| Handler | `maltingBarleyQuality` (`crop-quality.ts:1888`). |
| Engine mutation | Grade `malting`/`feed` and `valueFactor` written to the lot. |
| Scheduler/Night caller | Harvest completion. |
| Persisted state | Lot grade, protein, moisture, germination. |
| Observation/alert | Not traced. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `maltingBarleyQuality`. |
| Evidence class | source-verified. |

A feed lot gets `valueFactor` clamped to 0.65–0.8, so the downgrade is persisted, not a notice.
