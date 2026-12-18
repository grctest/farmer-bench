# Stage 3 — Source catalog

**Question:** trace `PUBLISHED_ADVICE_SOURCES`; is every catalogued source's hidden truth withheld before it reaches the tool layer?

## What works

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` is a closed table of eight rows (`info-network.ts:51–132`): `neighbour_coffee`, `extension_bulletin`, `crop_consultant`, `herd_veterinarian`, `farm_lender`, `equipment_dealer`, `market_analyst`, `paid_weather_service`. Each row is exactly `id/kind/accuracy/bias/costCents/lagDays/ownerHours/sellsRecommendation` — there is no `truth`, `noise`, `groundedValue` or realized-outcome field to disclose. Accuracy spans 0.55–0.9, bias 0.01–0.2, lag 0–3 days, matching `lat.md/information-programs.md#Advice and rumours`.
- `src/farmbench/engine/info-network.ts#adviceSource` throws `RangeError` for an unknown id (`info-network.ts:135–143`); `get_advice` converts that to an `UNKNOWN_ID` result listing available ids (`info-advice.ts:436–445`), so a caller cannot probe a non-catalogued source id.
- Every source is advertised with identical published terms in both the observation (`observe.ts:4157–4166`) and the tool's `sources` array (`info-advice.ts:362–378`), the latter adding `coveredBySubscription` from state-derived `advisedVisitCostCents`. No catalog row carries a concealed value.
- `adviceSource` is also consumed by `adviceObservation`, `adviceConflictDiscount`, `adviceQualityMultiplier`, `dealerEquipmentRecommendation` and `makePendingAdviceRequest` — all derive from published fields.

## What is broken or missing

- Nothing at the catalog layer. The leak is downstream: the handler computes a per-topic `truth` (`info-advice.ts:524–538`, `market-advice.ts#adviceTopicTruth`) and feeds it into `adviceObservation`, and for weather topics republishes that same truth through `forecast.point`/`storm` (Stage 4/5, F2). The catalog is clean; the observation sanitizer is bypassed by the tool response.

## Evidence / live-caller chain

- `info-network.ts#PUBLISHED_ADVICE_SOURCES` → `adviceSource` → `info-advice.ts:438` → `sources` result (`info-advice.ts:362`) and `observe.ts#buildObservation` → `adviceSources` (`observe.ts:4157`). All source-verified.
- No fixed-seed dispatcher probe was run; runtime behavior was not re-probed.
