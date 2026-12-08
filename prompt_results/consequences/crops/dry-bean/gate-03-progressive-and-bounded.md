# Gate 3 — Progressive and bounded (dry bean)

Verdict: **Partial (bounded, but magnitude ignores acres).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Harvest / Night storage. |
| Handler | `dryBeanPodShatterLb`; `binSpoilageLossBu`; `mycotoxinRiskIndex`. |
| Engine mutation | Shatter `min(400, past*12)` (`crop-quality.ts:2112`); storage shrink. |
| Scheduler/Night caller | Harvest + market Night. |
| Persisted state | Lot quantity/grade. |
| Observation/alert | Shatter alert. |
| Recovery | Re-dry. |
| Buyer/disposal gate | Severe moisture 22%. |
| Ledger/NAV | Not traced. |
| Source symbol | `dryBeanPodShatterLb`. |
| Evidence class | source-verified. |

`input.acres` is only used as a positive guard (`crop-quality.ts:2111`), not as a multiplier, so the
loss is per field rather than per acre (finding D1).

Enhancement pass: the shatter curve is not reached from the zoned harvest path at all
(`crop-zone-commit.ts:433-579`), so in standard runs the bounded-loss claim is untested by settlement
(NEW-01).
