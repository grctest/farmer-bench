# Stage 3 - Advice observation

Does `adviceObservation` produce a seeded noisy signal with the documented bias
and lag?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Helper | `truth*(1+bias) + noise*(1-accuracy)*|scale|` | `src/farmbench/engine/info-network.ts:431-470` |
| Error band | published-parameter-derived, 0.25 buckets, fidelity floored at 0.15 | `info-network.ts:390`, `:449-460` |
| Hidden truth omitted | `AdviceObservation` has no `truth` field | `info-network.ts:405-418` |
| Lag scheduling | `makePendingAdviceRequest` -> `addInfoDays` | `src/farmbench/engine/market-advice.ts:317-355` |
| Delivery on due day | `advanceAdviceNight` | `market-advice.ts:358-472` |
| Persisted signal | `deliveredSignals[signalRef]`, `lastPriceSignal` | `market-advice.ts:436-469` |
| Freshness | `adviceSaleDecision` rejects stale/unknown | `market-advice.ts:475-498` |

## Trace

A paid read stages a request with a noise draw, fidelity multiplier and due date
(now + source lag). On the due Night, `advanceAdviceNight` grounds the topic in
current engine truth (price = market close), calls `adviceObservation`, and stores
a `PriceSignal` carrying the observation, expiry, cap and accuracy. The signal is
only usable after delivery.

## What works

- Bias pulls the reported value; noise scales with `1 - accuracy`.
- Lag is enforced: the immediate read is marked not decision-usable and the
  delayed signal is what a sale can consume.
- The published band cannot algebraically recover truth (no realized error draw).

## What is broken

- The band is explicitly *not* an upper bound; a large noise draw can exceed it
  (`info-network.ts:402-403`). An agent treating `value ± errorBand` as a bound
  can be badly wrong. Documented honestly but still an agent-friction risk
  (AR-6).

## Fix

Return an explicit `errorBandIsBound: false` flag, or publish a bounded quantile.

## Evidence class

source-verified.
