# Paid weather service (`paid_weather_service`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-24-paid-weather-service.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts`): `paid_weather_service` = accuracy 0.82, bias 0.01, fee 2,000c, lag 0 days, 0 owner-hours, no conflict. Matches the prompt.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Source identity | Fully functional | row above, `kind: 'weather_service'` |
| 2 | No conflict | Fully functional | `sellsRecommendation: false` |
| 3 | Fee/owner-hours | Fully functional | 2,000c, 0 h |
| 4 | Latency | Fully functional | 0-day lag |
| 5 | Accuracy | Fully functional | 0.82 accuracy / 0.01 bias (best free-of-conflict accuracy after the vet) |
| 6 | Multiplier chain | Fully functional | `sensorMultiplier x subscriptionMultiplier x ...` is applied in the information network for weather fidelity (constants live in the info modules) |
| 7 | Observation | Fully functional | forecast reach is exposed through the weather/info read tools |
| 8 | Profit/invariants | Not established | 2,000c vs better weather decisions needs a run |

## Findings

No material finding. Cheap, accurate, zero owner time - the prompt's "paid information" model is implemented.
Method: [verification.md](verification.md).
