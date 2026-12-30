# 03 — Advice observation: seeded noisy signal with documented bias and lag

**Requirement:** `adviceObservation` must produce a seeded noisy signal with the documented bias and lag, and a paid read must deliver a decision-usable signal after the lag.

## What works (source-verified + runtime-probed)

The live read path is:

`get_advice` → `adviceObservation` → `makePendingAdviceRequest` → Night pass (`finance-system.ts` → `advanceAdviceNight`) → `adviceObservation` → `deliveredSignals[signalRef]` → `get_advice {signalRef}` / `sell_spot {signalRef}`.

1. **Seeded noise.** `get_advice` draws `noise` from the isolated `advice` stream (`uniform(seed, 'advice', day, rngPhaseCoordinate(year, phase, 'advice', sourceId), 0)`), scales it by `fidelityMultiplier * stalenessMultiplier` (staleness `1 + lagDays * 0.15`), and passes it to `adviceObservation(sourceId, truth, noise, fidelityMultiplier)`.
2. **Bias pulls the value.** `src/farmbench/engine/info-network.ts#adviceObservation` computes `value = truth * (1 + bias) + noise * (1 - accuracy) * |truth|` and rounds to 2 decimals. On seed 1, `market_analyst` (accuracy 0.6, bias 0.1) returned `value: 454.54` against a request-day corn quote, with `accuracy: 0.6`, `bias: 0.1`, `conflictOfInterest: false`. Evidence: `probes/probe-orientation.seed1.out` (`GET_ADVICE_PRICE_READ.observation`).
3. **Coarse published error band.** `errorBand = ceil(((bias + (1 - accuracy)) * max(1, |rounded|) * 1.5 * fidelity) * 4) / 4`, where `fidelity` is clamped to `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15..1`. On seed 1 the analyst read returned `errorBand: 170.5` on `value: 454.54`. The band is computed from published parameters, never from the realized noise draw.
4. **Fidelity chain applies.** `fidelityMultiplier = max(0.15, min(1, sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier(source.id) * knowledgeFlagReduction))`. For `market_analyst` with quality `accuracy - bias = 0.5`, `observationFidelity: 0.5` and `errorBandBeforeSensor == errorBandAfterSensor == 170.5`. Evidence: `probes/probe-orientation.seed1.out`.
5. **Lag schedules delivery.** `makePendingAdviceRequest` sets `dueAt = addInfoDays(requestDay, lagDays)` and `expires = addInfoDays(dueAt, ADVICE_SIGNAL_FRESHNESS_DAYS)`. On seed 1: request day 1, `lagDays: 1`, `dueAt: day 2`, `observedAt: day 2`, `expiresAt: day 4` (read clock), `signalExpiry: day 5` (decision clock), `capBps: 100`, `standingEffect: 'none'`. Evidence: `probes/probe-signal-to-sale.seed1.out` (`DELIVERY`).
6. **Immediate read is provisional.** The purchase response marks `decisionUsable: false`, `advisoryOnly: false` for price, `provisional: true`, and carries the staged `signalRef` and `decisionUsableAt`. Only the delivered signal is decision-usable.
7. **Read retention.** `recordAdviceRead` retains the read with `expiresAt`, and `get_observation.info.adviceReads` publishes value, errorBand, ageDays, deliveredLagDays, confidence and questionFit (`probes/probe-rumour-and-delivery.seed1.out` `AFTER_BUY_OBSERVATION.adviceReads`).
8. **Dedupe.** A repeated source/topic/day read is refused with `DUPLICATE_ADVICE_REQUEST` before any charge (`probes/probe-orientation.seed1.out` `DUPLICATE_READ`).

The Night hook is live: `src/farmbench/engine/finance-system.ts` calls `advanceAdviceNight(next, ctx.clock)` inside the finance system, which is always assembled in `createStandardSystems` (`src/farmbench/engine/systems.ts` names `finance` as always-run).

## What is broken or missing

### No delivery notice or alert when a due signal becomes usable (Low)

`advanceAdviceNight` moves the request from `pendingAdviceRequests` into `deliveredSignals` and sets `lastPriceSignal`, but nothing publishes a notice or alert. `get_observation` continues to show `info.pendingAdvice` only while the request is pending; after delivery the pending entry simply disappears (`probes/probe-rumour-and-delivery.seed1.out` `AFTER_DELIVERY_OBSERVATION.pendingAdvice: []`). The agent must remember the `signalRef` from the purchase response and re-query `get_advice {signalRef}` (or read `adviceSignalView`) after `dueAt`. Combined with F1 (the `marketing.adviceSignal` slice is pruned), delivery is not proactively discoverable.

Fix in `findings-and-fixes.md` F3.

## Verdict for this stage

**Works.** `adviceObservation` is seeded, biased and lagged as documented, and the delivered signal is stored in persisted state and readable through `get_advice`.
