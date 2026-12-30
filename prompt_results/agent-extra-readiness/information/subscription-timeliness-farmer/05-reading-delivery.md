# 05 — Reading delivery

Question: does the subscribed reading actually change value, or only the reported metadata?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` says the `info`
slice is advisory projection (`settlementInput: false`), and `get_advice`
publishes a provisional same-day read (`decisionUsable: false`) and a delayed
delivered signal (`observedAt = dueAt`). The delivered signal is the reading an
agent can consume.

## What the source does

- `get_advice` computes the observation from the same noise draw with
  `fidelityMultiplier = sensor * subscription * adviceQuality * knowledgeFlags`
  (`info-advice.ts:592–601`) and builds the immediate `AdviceRead` with
  `decisionUsable: false` (`info-advice.ts:802`).
- The pending request stores `noise` and `fidelity`
  (`market-advice.ts#makePendingAdviceRequest`), and
  `advanceAdviceNight` recomputes `adviceObservation(request.sourceId,
  grounded.truth, request.noise, request.fidelity)` at delivery
  (`market-advice.ts:426–435`), so the delivered value carries the subscribed
  fidelity rather than only a metadata label.
- `get_advice` with `signalRef` resolves the stored delivered signal through
  `adviceSaleDecision` (`info-advice.ts:331–372`).

## Runtime probe (seed 1)

`probes/probe-subscription-loop.seed1.out`:

| Reading | Without subscription | With `market_news` |
|---|---|---|
| immediate value | `454.54` | `476.92` |
| immediate error band | `170.5` | `116.25` |
| delivered value (day 1) | not delivered | `476.92 ± 116.25` |
| delivered value (day 2) | `454.54 ± 170.5` | n/a (already delivered) |
| `get_advice(signalRef)` | `NOT_FOUND` (not delivered yet) | `OK`, `value: 476.92`, `truthObservedAt: day 1`, `capBps: 100` |

Scouting (`probe-subscription-loop.seed1.out` → `scouting*`): the delivered
observation values differ and the subscribed read is closer to the engine
truth on all three keys (see [03-fidelity-effect.md](03-fidelity-effect.md)).

## What is broken or missing

- **F-01 (High)** — Weather-topic paid reads never deliver: `get_advice` for
  `paid_weather_service` returns `VALIDATION_ERROR` /
  `INVARIANT_VIOLATION: weather advice request is invalid` with or without
  `weather_premium` (`probes/probe-subscription-variants.seed1.out` →
  `weatherWithoutSubscription.adviceError`,
  `weatherWithSubscription.adviceError`). The `weatherSignalRequests` state
  cannot pass `assertAdviceState`, so the weather reading (and its subscribed
  fidelity/timeliness) never reaches the agent.
- `weather_premium` does change a different read: `get_weather_forecast`
  returns detailed central 80% bands instead of coarse bands
  (`bandDetail: 'coarse'` → detailed, `tMaxC` p10–p90 `10.4–14.8 → 11.5–13.7`).
  That is a real reading change, but it is not the paid weather-advice read.
- **F-04 (Medium)** — Retained reads are displayed with recalculated
  `chargedCostCents`/`deliveredLagDays` after a subscription purchase (the
  persisted read does not store what was actually charged/lagged).

## Verdict

**Works for the covered price/scouting paths; blocked for weather advice.**
The subscribed reading changes value (not just metadata) and the delivered
signal is retrievable. Weather advice cannot be delivered at all (F-01).

## Evidence class

- `doc-verified` — `lat.md/information-programs.md#Sensors and subscriptions`.
- `source-verified` — `info-advice.ts#get_advice`, `market-advice.ts:346–445`,
  `adviceSaleDecision` (`market-advice.ts:527`).
- `runtime-probed` — `probes/probe-subscription-loop.seed1.ts`,
  `probes/probe-subscription-variants.seed1.ts` (seed 1).

