# Stage 5 — Reading delivery

**Question:** does the subscribed reading actually change value, or only reported metadata?

**Source-verified — value changes; delivery is topic-scoped.** For every priced source, `adviceSubscriptionMultiplier` feeds `fidelityMultiplier`, which scales the noise draw in `adviceObservation`, so the immediate `value` and `errorBand` differ with and without a covering subscription. `get_advice` also persists the read through `recordAdviceRead` and stages a `PriceSignal` when the topic is a market topic (`info-advice.ts:532-543`).

**The seam:** `pending` is created only for `marketTopic = isAdviceTopic(topic)` (line 532). Weather topics (`weather`, `heat`, `cold`, `storm`, `frost`) and `equipment` produce `pending === null`, so `dueAt`/`signalRef` are omitted and `decisionUsableAt` falls back to `current` while `decisionUsable` is hardcoded `false` (line 598). For those topics:

- the lag affects only the noise multiplier and the `provisionalLabelDay` display;
- the read is marked permanently not decision-usable, with a "usable at" timestamp equal to now — a contradiction an agent cannot resolve;
- no later `signalRef` read can return a delivered value (`adviceSaleDecision` would report `UNKNOWN_ID`).

A subscribed weather source (`paid_weather_service`, lag 0) is unaffected in practice, but a subscribed agronomist read on a weather topic would advertise lag 1→0 with no delivery effect.

**Verdict:** fidelity is real; timeliness is real only for market topics. **Fix:** stage a pending signal for all priced topics (extending `advanceAdviceNight` to weather/equipment signals) or set `decisionUsable: true` when `pending === null` and correctly describe lag as display-only for those topics.
