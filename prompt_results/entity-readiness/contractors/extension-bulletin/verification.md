# Verification - extension bulletin

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `extension_bulletin` row (0.78 accuracy, 0.02 bias, 0c, 3-day lag, 0.25 owner-hours, sellsRecommendation false) at info-network.ts:65-74.
- Advice is exposed through `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (single `get_advice` registration at info-advice.ts:238).
- Owner hours: `chargeAdviceHours` (market-advice.ts:175-199) increments `wellbeing.workedHoursToday` and `infoNetwork.adviceOwnerHoursToday`; the scheduler reads that seam (scheduler/capacity.ts:531).
- Lag: `advisedLagDays` (info-subscriptions.ts:190-204) leaves the 3-day lag unchanged for this source; market-topic reads stage a `PendingAdviceRequest` (info-advice.ts:646-663) resolved by `advanceAdviceNight` (market-advice.ts:358-472, called at finance-system.ts:197); the delivered price signal is consumed by `sell_spot` (markets-tool-sell-spot.ts:679) through `adviceSalePriceMultiplier` (market-advice.ts:513-547).
- Persistence: `recordAdviceRead`/`activeAdviceReads`/`adviceAlerts` (info-state.ts:205, 230-292).
- Noise: `adviceObservation` (info-network.ts:431-470) with `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (info-network.ts:390); `adviceQualityMultiplier` = 0.76 for this source (info-network.ts:492-500).

## Not verified

- The exact persistence and expiry of bulletin advice (no runtime probe).
- Any economic outcome (no probe).

## Enhancement pass

Re-verified: the published profile row, the single registry entry, zero-cash access with the 0.25 owner-hour charge, 3-day lag staging for market topics, the seeded noise band, and persistence/alerts.
Could not re-verify: delivery of a staged signal on its due day and the economic value of the advice - no dispatcher probe was authorized, so runtime is not re-probed (a fixed run would be seed 42, `realism_v1`, opening scenario "standard diversified farm", 365 days).
Queries used: grep `extension_bulletin`, `PUBLISHED_ADVICE_SOURCES`, `advanceAdviceNight`, `adviceSalePriceMultiplier`, `workedHoursToday`, `adviceOwnerHoursToday`, `OWNER_OPERATOR_BANDS`, `maxHoursPerDay`; reads of info-advice.ts, info-network.ts, market-advice.ts, info-state.ts, info-subscriptions.ts, labor.ts and scheduler/capacity.ts.
Evidence-class summary: every claim above is **source-verified**; none is runtime-probed or committed-artifact.
Scope note: non-market topics (weather/equipment) from a free source charge owner hours but stage no signal - only market topics and `paid_weather_service` call `makePendingAdviceRequest` (info-advice.ts:646-679) - and the result is explicitly `decisionUsable: false`/`advisoryOnly`, so this is published design rather than hidden state. The stage-6 "suggestion only" wording was corrected because a delivered price signal does move `sell_spot`, bounded to 100 bps.
