# Stage 5 — Reading delivery

Does the subscribed reading actually change value, or only the reported metadata?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Advice noise scaled by subscription fidelity | Yes | `fidelityMultiplier` `src/farmbench/tools/registry/info-advice.ts:549-567`; `noise` `:579-595`; `adviceObservation` `:596-601`
| Band narrowed by fidelity | Yes | `src/farmbench/engine/info-network.ts:451-460`
| Forecast bands tightened | Yes | `publishedForecast` `info-advice.ts:187-211,602-606`
| Free weather forecast detail changes with premium | Yes | `observe.ts:543-598` (`bandDetail` and coarsening)
| Premium changes forecast noise | **No** (Low, F2) | `observe.ts` applies no subscription noise to the forecast; only band detail
| Delivered signal value is the subscription-adjusted observation | Yes | `market-advice.ts:384-389`

## Trace

- Tool/schema: `get_advice`, `get_weather_forecast`.
- Handler: fidelity chain.
- Engine mutation: none for the reading.
- Observation/alert: `observationFidelity` echoed (`info-advice.ts:771`).
- Evidence class: source-verified.

Verdict: Functional in `get_advice`; the free forecast only gains detail.
