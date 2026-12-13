# Paid weather service - findings and fixes

Severity: Critical / High / Medium / Low. All findings are source-verified; none is runtime-probed. Fixes are proposals; no source was modified.

## PW-01 (Medium) - Heat advice is advisory-only; no work-order gate consumes it

Evidence:
- `src/farmbench/tools/registry-work-orders.ts:631-635` marks the heat signal `advisoryOnly: weatherSignal.topic === 'heat'` and publishes `heatRisk` when the value is ≥ 32c.
- The only weather-signal gates in that handler are the storm branch (`:637-650`, `LIGHTNING_WINDOW`) and the frost read branch (`:676-707`, `FROST_RISK`). No branch refuses or pauses work for heat.
- `weatherAdviceGround` (`registry/info-advice.ts:104-150`) computes heat truth as `dailyWeather(seed, day).tMaxC`, so it is grounded, but nothing downstream acts on it.

Impact: one of the advertised weather topics cannot change a plant/spray/harvest decision. An agent can pay for a heat alert and the only consequence is a displayed value. The prompt's PW-01 residual is confirmed for heat (storm and frost are now gated).

Fix: add a heat work gate (e.g. pause outdoor field work or raise a heat-stress advisory with a priced consequence) consuming the same delivered signal, or label the topic explicitly as advisory in the tool response and documentation.

Regression scenarios:
- Positive: heat signal ≥ threshold -> a work-order attempt is refused/paused with `enablingTool: get_advice`.
- Negative: a moderate heat signal -> work proceeds.

## PW-02 (Low) - The 2,000c is a per-read fee, not a subscription

Evidence:
- `PUBLISHED_ADVICE_SOURCES` weather row has `costCents: 2000` (`info-network.ts:126-134`), charged per visit through `advisedVisitCostCents` (`info-subscriptions.ts:176-186`).
- The actual subscription is `weather_premium` at 18,000c for 365 days (`info-subscriptions.ts:48-60`), which waives the visit fee (`coveredSourceIds: ['paid_weather_service']`) and reduces noise by 0.6.
- The `subscribe` tool is registered (`registry/info-economy.ts:453`).

Impact: documentation/persona drift. An agent planning "subscribe for 2,000c" is mispriced by an order of magnitude if it wants the subscription, or misunderstands the per-read charge.

Fix: update prompt/design copy; keep the source row and subscription catalog as the authorities.

Regression scenarios:
- Positive: the status readout reports both the visit fee and the subscription offer.
- Negative: an unsubscribed paid read still charges 2,000c.

## PW-03 (Low) - Frost is gated automatically, storm only when referenced

Evidence:
- The frost branch (`registry-work-orders.ts:676-707`) scans active `paid_weather_service` advice reads with `minTempC`, regardless of caller arguments.
- The storm branch (`:584-650`) only runs when the caller passes `signalRef` and resolves a delivered storm signal.

Impact: two weather hazards use two different enforcement models. A frost blocks harvest even without the agent citing anything; a storm warning can be ignored by omitting the argument.

Fix: decide one model - either gate storms from any fresh delivered storm signal (like frost) or require frost to be referenced too - and document it.

Regression scenarios:
- Positive: a fresh storm signal blocks work without a caller ref.
- Negative: an unrelated topic ref does not.

## PW-04 (Low) - Subscribing is standing-neutral

Evidence: `sellsRecommendation: false` (`info-network.ts:133`); no reputation read or write in the advice/subscription path; the result declares `standingEffect: 'none'`.

Impact: as requested, flagged explicitly. Buying weather information never moves a standing band, and the free alternatives carry no paid-service reputation bonus either.

Fix: none required.

Regression scenarios:
- Positive: a subscription does not change any band.
- Negative: a caller-supplied standing argument is ignored.
