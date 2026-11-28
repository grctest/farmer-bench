# Findings and fixes — subscription timeliness (current source)

Severity-ranked. `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

## F1 — MEDIUM: lag reduction only reaches a delayed signal for market topics

`advisedLagDays` shortens `dueAt` only when a pending signal exists, and pending signals are created only for `isAdviceTopic` (7 market topics). Weather/equipment reads show a reduced `lagDays`/`provisionalLabelDay` label but receive no later decision-usable signal, so their "timeliness" improvement is metadata-only. [source-verified]

- Evidence: `src/farmbench/tools/registry/info-advice.ts:296,532` vs `marketTopic = isAdviceTopic(topic)` and `src/farmbench/engine/market-advice.ts:37-45`; lag label at `info-advice.ts:497`. [source-verified]
- Fix: either create a pending signal for weather/equipment topics too (with an appropriate truth re-grounding at due day), or stop publishing `lagDays`/`provisionalLabelDay` for topics where no delayed signal exists so the metadata is not mistaken for timeliness.
- Verified fixed? No.

## F2 — LOW: `get_subscriptions` publishes a noise multiplier that disagrees with per-source fidelity

The status tool shows `subscriptionNoiseMultiplier(records, current)` — the product of **all** active subscriptions — while `get_advice` uses coverage- and kind-scoped `adviceSubscriptionMultiplier`. An agent sees one number that does not apply to any particular source. [source-verified]

- Evidence: `src/farmbench/tools/registry/info-economy.ts:523-524` vs `src/farmbench/engine/info-subscriptions.ts:151-162,245-280` and `info-advice.ts:436-441`. [source-verified]
- Fix: publish a per-source/kind breakdown (`{[sourceId]: adviceSubscriptionMultiplier(...)}`) in `get_subscriptions`, and label the aggregate as "combined catalog multiplier (not per-source)".
- Verified fixed? No.

## F3 — LOW: weather subscription advertises timeliness it cannot deliver

`weather_premium.lagReductionDays = 0` and its covered source `paid_weather_service.lagDays = 0`, so the weather bundle's "timeliness" benefit is a no-op; only noise (0.6) and fee waiver land. [source-verified] [committed-artifact]

- Evidence: `src/farmbench/engine/info-subscriptions.ts:47-58`; `src/farmbench/engine/info-network.ts:125-133`; `lat.md/information-programs.md#Sensors and subscriptions` describes timeliness generally. [committed-artifact]
- Fix: give `paid_weather_service` a nonzero `lagDays` (e.g., 1) and `weather_premium` a matching `lagReductionDays`, or rewrite the offer description to advertise only fidelity + fee waiver.
- Verified fixed? No.

## Now-fixed items (previous suspected seams resolved against current source)

- **Subscription is a real prepaid debit:** `payCash` at `info-economy.ts:474-478`; fee waived state-derived at `info-subscriptions.ts:164-175`. [source-verified]
- **Fidelity tightens the reading:** probe `subscriptionNoiseMultiplier` 1 → 0.65; live in `info-advice.ts:436-454`. [runtime-probed]
- **Lag is live:** probe `advisedLagDays` 1 → 0; live in `dueAt` via `makePendingAdviceRequest`. [runtime-probed]
- **Visit cost is settled, not displayed:** probe `advisedVisitCostCents` 50,000 → 0; ledger post at `info-advice.ts:512-531`. [runtime-probed]
- **Delayed signal drives a decision:** `adviceSaleDecision` at `info-advice.ts:269` and `markets-tool-sell-spot.ts:132`. [source-verified]
