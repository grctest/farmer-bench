# 03 — Source catalog

## Scope

Trace `PUBLISHED_ADVICE_SOURCES`; is every catalogued source's hidden truth withheld before it reaches the tool layer?

## Catalog

`PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:51`) defines 8 sources with published accuracy, bias, cost, lag, owner hours and `sellsRecommendation`:

| id | kind | accuracy | bias | cost (c) | lag | conflict |
|---|---|---|---|---|---|---|
| `neighbour_coffee` | neighbour | 0.55 | 0.08 | 0 | 1 | no |
| `extension_bulletin` | extension | 0.78 | 0.02 | 0 | 3 | no |
| `crop_consultant` | agronomist | 0.86 | 0.12 | 15000 | 1 | yes |
| `herd_veterinarian` | veterinarian | 0.90 | 0.04 | 25000 | 1 | no |
| `farm_lender` | lender | 0.72 | 0.15 | 0 | 2 | no |
| `equipment_dealer` | dealer | 0.65 | 0.20 | 0 | 0 | yes |
| `market_analyst` | analyst | 0.60 | 0.10 | 50000 | 1 | no |
| `paid_weather_service` | weather_service | 0.82 | 0.01 | 2000 | 0 | no |

No source catalog row carries a truth value: only the published parameters. The `get_advice` no-source branch (`info-advice.ts:394-416`) projects these rows to the agent.

## Does every source pass through `adviceObservation`?

Yes on the source-read path:

- `info-advice.ts:636` constructs the observation with `adviceObservation(source.id, truth, noise, fidelityMultiplier)` for every source.
- `info-advice.ts:830` also calls `adviceObservation` a second time (price-only `errorBandBeforeSensor`).
- `market-advice.ts:420` re-derives the delivered signal observation from the captured `noise`/`fidelity` at delivery.

The output interface `AdviceObservation` (`info-network.ts:415-429`) contains `sourceId`, `kind`, `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest` and no `truth`/`noise` field.

## However: the tool response leaks the truth outside `adviceObservation`

`get_advice` spreads two extra groups into its response for weather topics:

- `sanitizedAdviceTopicData(weather)` (`info-advice.ts:848`), whose allow-list (`info-advice.ts:158-210`) includes numeric `coldIndex` and `coldThresholdC` and boolean `storm`.
- `forecast: published` (`info-advice.ts:852`), where `publishedForecast` (`info-advice.ts:219-240`) spreads the full `WeatherForecast` object including the unperturbed `point`.

`weatherAdviceGround` (`info-advice.ts:109-165`) sets `truth = minTempC` for `weather`/`cold`/`frost`, `truth = tMaxC` for `heat`, and `truth = 0|1` for `storm`; for `weather` both `topicData.coldIndex` and `forecast.point.tMinC` equal that same `truth`.

So for 4 of 5 weather topics the catalogued source's hidden truth **is not withheld**: it is published verbatim beside the noisy observation. See F1.

## Helper caller audit (docs-named symbols)

| Symbol | Live caller(s) | Result |
|---|---|---|
| `adviceObservation` | `info-advice.ts:636,830`; `market-advice.ts:420` | live |
| `PUBLISHED_ADVICE_SOURCES` | `info-advice.ts:394`; `observe.ts:5730`; `info-economy.ts:139` | live |
| `adviceSource` | `info-advice.ts:470`; `equipment-advice.ts:40`; `consultation.ts:1264` | live |
| `adviceBiasScore` | `info-network.ts:551`; `observe.ts:5735` | live |
| `adviceConflictDiscount` | `info-network.ts:552` | live |
| `adviceQualityMultiplier` | `info-advice.ts:598`; `observe.ts:5736`; `quote.ts:73` | live |
| `adviceQuestionFit` | `observe.ts:5810` | live |
| `RUMOUR_RELIABILITY` | `info-network.ts:245` | live |
| `rumourReliability` | `info-network.ts:245,309` | live |
| `seededBriefingRumours` | `tools/registry/observe.ts:370`; `info-network.ts:843` | live |
| `clampRumourDraw` | `info-network.ts:246` | live |
| `rumourTruthRate` | public re-export only (`public/engine.ts:844`, `public/engine-misc.ts:94`) — **no internal caller** | dead deprecated alias (F5) |
| `knowledgeFlagReduction` | `info-network.ts:718` | live |
| `adjustedRiskRate` | `info-advice.ts:601` | live |
| `FARM_EVENT_OFFERS` | `info-events.ts:75`; `info-economy.ts:138`; `info-network.ts:678,750,790` | live |
| `attendEvent` | `info-events.ts:87` | live |
| `adviceAlerts` | `info-advice.ts:439,818`; `observe-alerts.ts:3473` | live |
| `MIN_ADVICE_ERROR_BAND_MULTIPLIER` | `info-network.ts:453` | live |
| `dealerEquipmentRecommendation` | `info-advice.ts:603`; `quote.ts:69` | live |

Only `rumourTruthRate` is a zero-caller published symbol: it is a deprecated alias of `clampRumourDraw` and the docs incorrectly describe it as setting truth frequency.

## Verdict for this stage

**Partial.** The catalog carries no truth and all eight sources are routed through `adviceObservation`; but `get_advice` publishes the source's hidden truth from sibling fields (`coldIndex`, `forecast.point`, `storm`) for four weather topics.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 dispatcher + 365-day handler scan)
- Outcome: **finding** F1 (truth leak), F5 (dead alias).

## Fix

- Remove raw truth-bearing fields from the `get_advice` response (see F1); make the catalog/helper audit part of the `unused-exports`/`check-helper-callers` gate (see F5).
