# Stage 3 — Tool surface

## Question

Do `get_advice`, `get_info_network` and `get_standing` surface both the standing band and the advice weighting?

## Intended contract (docs)

`lat.md/tool-catalog.md#Info, compliance, and systems` (line 41) lists `infoAdviceToolEntries` (`get_advice`) as the advice publisher. `lat.md/tool-catalog.md#Observation and memory` (line 11) lists `observeToolEntries` for reads. `lat.md/tools.md#Observations` (lines 19–24) says compact views expose farm truth without leaking internal/operator-only state. The prompt requires the `get_advice` and `get_standing` payloads to surface the band *together with* the weighting actually applied.

## What works

- All three tools are registered and reachable at `--seed 1` (403-tool registry; probe `relevantTools` includes `get_advice`, `get_standing`, `get_info_network`).
- `get_standing` is functional: `src/farmbench/tools/registry/observe.ts:1125-1142` returns the standing band plus `reputationReport(state)` and `communityReport(state)`. Probe: `standingTool` = `good`/`watch`/`poor` across the three cloned finance states.
- `get_advice` is functional, not a no-op: the paid branch posts a ledger entry and debits cash (`src/farmbench/tools/registry/info-advice.ts:187-206`, cash resynced at line 214) and increments `adviceVisits`/`workedHoursToday` (lines 216-233).
- `get_info_network` publishes the real advice metadata: `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127-165` returns `catalogue().adviceSources` (line 122 of that file → `PUBLISHED_ADVICE_SOURCES`) with accuracy, bias, cost, lag, ownerHours and conflict-of-interest, plus sensors/subscriptions/rumours/scouting/trials.

## What is broken or missing for an AI agent

- **No band and no weight in either advice payload.** Paid `get_advice` data keys (`info-advice.ts:236-251`) are `sourceId, kind, topic, costCents, publishedCostCents, ownerHours, lagDays, publishedLagDays, observedAt, accuracy, bias, conflictOfInterest, observationFidelity, observation`. Probe: `paidTopKeysHasStanding:false`. `get_info_network` keys (probe) are `adviceVisits, catalogue, forecastSubmissions, installedSensorCount, knowledgeFlags, marketingPlan, marketingPlanEvaluation, rumours, scouting, sensors, stripTrials, subscriptions`; `infoNetworkMentionsStanding:false`. The agent cannot see the band or any advice weight where it receives advice.
- **The three tools are disconnected.** `get_advice` never reads `standingRating`; `get_standing` never reads `adviceObservation` or `advisorAdvice`; `get_info_network` reports sources but no standing. There is no tool call sequence that yields "this advisor's band → this weight → this recommendation."
- **The fidelity field is not a standing weight.** `observationFidelity` (`info-advice.ts:249`) is `sensorMultiplier * subscriptionMultiplier` clamped to `[0.15,1]` (lines 151-165). It changes with sensors/subscriptions, never with the standing band (Stage 4 probe). An agent cannot tell from the payload that no standing weight exists.
- **Conflict-of-interest is displayed but not applied here.** `conflictOfInterest` is published at `info-advice.ts:248`, but the helper that would discount it (`adviceQualityMultiplier`, Stage 6) is not in this computation.

## Fix

1. Add `standingBand` and `standingWeight` to `get_advice`'s published data (`info-advice.ts:236-251`), sourced from `standingRating(...)` and the (new) weight function; include the same fields in `get_standing` so the band and weight appear together.
2. Add a `standing`/`adviceWeighting` view to `informationNetworkSnapshot` (`info-economy.ts:127-165`) so `get_info_network` exposes what `lat.md/tools.md#Observations` implies — an observable trust/weighting signal.
3. If no weighting is implemented, remove `observationFidelity` from the advice payload or rename it to `sensorSubscriptionFidelity` to stop implying a trust weight.

## Evidence citations

`src/farmbench/tools/registry/info-advice.ts#get_advice:41-255` (published data 236-251, fidelity 151-165, ledger 187-206); `src/farmbench/tools/registry/observe.ts#get_standing:1120-1143`, `#get_info_network:1200-1215`; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127-165`; `--seed 1` probe fields `paidTopKeysHasStanding:false`, `infoNetworkKeys`, `infoNetworkMentionsStanding:false`.
