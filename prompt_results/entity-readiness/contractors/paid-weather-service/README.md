# Paid weather service (`paid_weather_service`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-24-paid-weather-service.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically -> Partially functional technically; economic result not established.**

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:125-134`): `paid_weather_service` = accuracy 0.82, bias 0.01, fee 2,000c, lag 0 days, 0 owner-hours, no conflict. Matches the prompt.

Enhancement pass: all 8 stage rows re-checked against current source; no runtime probe. 7 confirmed, 1 corrected, 0 invalidated, 1 new. See [verification.md](verification.md).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Source identity | Fully functional | row above (`info-network.ts:125-134`), `kind: 'weather_service'`; exactly one `get_advice` registration (`tools/registry/info-advice.ts:238`) |
| 2 | No conflict | Fully functional | `sellsRecommendation: false` |
| 3 | Fee/owner-hours | Fully functional | 2,000c (`advisedVisitCostCents` waives it while `weather_premium` is active), 0 h |
| 4 | Latency | Fully functional | 0-day lag (`advisedLagDays`) |
| 5 | Accuracy | Fully functional | 0.82 accuracy / 0.01 bias (best free-of-conflict accuracy after the vet) |
| 6 | Multiplier chain | Fully functional | `sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier(source.id) * adjustedRiskRate(1, knowledgeFlags)` is applied at `info-advice.ts:558-567` |
| 7 | Observation | Fully functional (corrected) | forecast reach is exposed through the weather/info read tools - but heat is advisory-only; only storm (delivered signal) and frost (advice read) reach a decision gate (NEW-01) |
| 8 | Profit/invariants | Not established | 2,000c vs better weather decisions needs a run |

## Findings

No material finding. Cheap, accurate, zero owner time - the prompt's "paid information" model is implemented.
Method: [verification.md](verification.md).

## New findings (enhancement pass)

### NEW-01 (Medium) - Heat advice never gates a decision

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/tools/registry-work-orders.ts:603-652`; `src/farmbench/tools/registry/info-advice.ts:122-127`, `:743`, `:794-796`.
- Why: the paid weather service advertises heat and cold indices, but the work-order gate only converts a delivered `storm` signal into `LIGHTNING_WINDOW` (`registry-work-orders.ts:636-652`). A `heat` signal is carried in the view with `advisoryOnly: true` (`:631`) and `heatRisk` is only a label (`:632-634`; `info-advice.ts:794-796`). Frost gates harvest through `activeAdviceReads` + `frostHarvestGate` (`registry-work-orders.ts:670-701`), and any weather read carrying `minTempC` participates, but a heat read carries no forecast and cannot change a work decision. An agent can pay 2,000c for a heat alert that no gate consumes.
- Fix: give heat the same delivered-signal gate as storm (defer or deny the affected outdoor operation with a specific code and `enablingTool: 'get_advice'`), or mark heat advisory in the source table and stop implying it is a decision input.
- Positive regression: a fresh heat signal above the trigger defers an outdoor operation and names the next enabling tool. Negative regression: a stale or absent heat signal leaves the operation unchanged; a frost read still blocks harvest.
