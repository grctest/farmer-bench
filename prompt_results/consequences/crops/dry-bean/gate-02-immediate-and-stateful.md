# Gate 2 — Immediate and stateful (dry bean)

Verdict: **Passed (source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest. |
| Handler | `dryBeanPodShatterLb` (`crop-quality.ts:2104`). |
| Engine mutation | Integer-pound shatter loss written to the lot (`crop-completion-harvest.ts:1128`). |
| Scheduler/Night caller | Harvest completion. |
| Persisted state | Lot quantity (lb), moisture, grade. |
| Observation/alert | Shatter alert. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `dryBeanPodShatterLb`. |
| Evidence class | source-verified. |

Shatter is `0` on or before day 234 and `round(min(400, past*12))` after.

Enhancement pass: this traces the whole-field path (`crop-completion-harvest.ts:1128`). Standard-mode
fields are zoned, and `harvestZone` settles the lot without shatter (NEW-01), so the Pass verdict
holds only for legacy zone-less runs.
