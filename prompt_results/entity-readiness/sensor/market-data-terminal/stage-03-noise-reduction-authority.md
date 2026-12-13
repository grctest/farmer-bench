# Stage 3 — Noise reduction authority

`marketSensorMultiplier` is a live input to price-advice fidelity: it multiplies the observation
noise for `topic='price'`, and the improved band reaches the agent through `get_advice`. It never
overrides the hidden price or a caller-supplied value. Its published field name is misleading.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Terminal multiplier | `marketSensorMultiplier` `info-sensors.ts:241-247` (`['market_terminal']`, fieldId null) | source-verified |
| Consumed by advice | `get_advice` handler: `sensorMultiplier = weather ? weatherSensorMultiplier : topic==='price' ? marketSensorMultiplier : 1` (`src/farmbench/tools/registry/info-advice.ts:543-549`) | source-verified |
| Folds into fidelity | `fidelityMultiplier = clamp(sensor × subscription × source quality × knowledge flags, 0.15, 1)` (`info-advice.ts:550-565`) | source-verified |
| Scales noise only | `noise = uniform(...) * fidelityMultiplier * stalenessMultiplier` (`info-advice.ts:580-597`); truth comes from `marketPrice`/grounded topic truth (`516-540`) | source-verified |
| Honest band | `adviceObservation(sourceId, truth, noise, fidelity)` publishes value ± band from published parameters (`info-network.ts#adviceObservation`) | source-verified |
| No caller override | no argument is read for the multiplier; `REJECTED_PRICE_ARG_KEYS` blocks caller price fields (`runner/dispatcher.ts:162-188`, `input-schema-fallbacks.ts:770-780`) | source-verified |
| Agent observability | result exposes `observationFidelity`, `marketSensorMultiplier`, `errorBandBeforeSensor`, `errorBandAfterSensor` for price reads (`info-advice.ts:768-790`) | source-verified |
| Staged signal keeps the band | `makePendingAdviceRequest` (`src/farmbench/engine/market-advice.ts:317`) stores `noise` and `fidelity` at read time (call site `info-advice.ts:629-650`) | source-verified |

## Trace

- Public action: `get_advice {sourceId, topic:'price'}`.
- Handler: `get_advice` invoke `info-advice.ts:270-800` (entry at `238`).
- Engine mutation: advice read recorded; pending price signal staged with its noise and fidelity.
- Scheduler/Night: signal delivery at `dueAt` (pending advice resolution).
- Persisted state/invariants: `adviceReads` (bounded 16), `pendingAdviceRequests`, `deliveredSignals`.
- Observation: observation ± band, fidelity, before/after error bands.
- Ledger/NAV: visit cost (waived when a subscription covers the source).
- Evidence: source-verified.

## Findings

- **MT-07 (Low):** the result key `marketSensorMultiplier` is published for every advice topic
  (`info-advice.ts:773`), including weather reads where the value is the weather-station multiplier
  and non-price reads where it is 1. An agent can misread it as a terminal-specific figure.
- Scope note (not a finding): the terminal multiplier applies to every price-topic read from any
  source, not only sources classed as market sources; price truth is market truth, so this is
  coherent, but the field name above makes it ambiguous.

## Verdict

**Fully functional for noise-reduction authority**, with one Low naming drift (MT-07). The
multiplier is source-derived, state-bound, bounded at 0.15, and never a price authority.
