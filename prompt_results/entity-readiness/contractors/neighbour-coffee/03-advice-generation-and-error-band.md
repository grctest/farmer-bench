# Stage 3 - Advice generation and error band

**Question:** do `adviceObservation` and `adviceQualityMultiplier` draw a seeded, bounded, noisy
recommendation with the published accuracy and bias, and is `MIN_ADVICE_ERROR_BAND_MULTIPLIER`
respected?

**Run record:** seed `farmbench-audit-neighbour-coffee-2026`, ruleset `realism_v1`, opening scenario
`standard`, horizon 365 days / 1,460 ticks. **Runtime not re-probed** - all arithmetic below is
source-derived, not a dispatcher probe.

## Evidence matrix

| # | Gate / check | Expected | Observed in current source | Class | Verdict |
|---|---|---|---|---|---|
| 1 | Executed: seeded draw | registered stream, replayable | noise = `(uniform(seed,'advice',day,rngPhaseCoordinate(year,phase,'advice',source.id),0)*2-1) * fidelity * staleness`; `'advice'` is in `src/farmbench/core/rng.ts#RNG_STREAMS` | source-verified | Pass |
| 2 | Executed: bounded noise | finite bound | `uniform` in [0,1), fidelity clamped to [0.15,1] twice, staleness `1 + lag*0.15`; so `|noise| <= 1.15` on the live path | source-verified | Pass |
| 3 | Effective: bias applied | published 0.08 enters the value | `value = truth*(1+bias) + noise*spread*|truth|`, `spread = 1-accuracy`; `src/farmbench/engine/info-network.ts#adviceObservation` | source-verified | Pass |
| 4 | Effective: accuracy is the published hit probability | 0.55 = P(direction right) | accuracy is used only as `spread = 1 - accuracy`; no direction draw exists. For `neighbour_coffee`: fidelity 0.47, staleness 1.15, so the truth multiplier `1.08 + 0.45*noise` lies in **[0.8368, 1.3232]** - the sign can never flip for any non-zero truth. The same bound holds for all eight sources (`max |noise|*spread` is 0.2432 or less, always below `1 + bias`) | source-verified | **Fail - NC-07** |
| 5 | Effective: error band from published parameters only | no realized-noise term | `errorBand = ceil((|bias|+spread)*max(1,|rounded|)*1.5*fidelity*4)/4` - uses bias, accuracy, rounded value and fidelity, never `|rounded-truth|` | source-verified | Pass |
| 6 | Effective: band floor | cannot narrow below 0.15x | `fidelity = max(MIN_ADVICE_ERROR_BAND_MULTIPLIER, min(1, fidelityMultiplier))` with `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` | source-verified | Pass |
| 7 | Effective: band covers the realized error for this source | band >= error | For `neighbour_coffee` at fidelity 0.47: band = `0.37365*|value|`. At the noise extremes, error = 0.1632 / 0.3232 truth versus band = 0.3126 / 0.4944 truth, so the band covers here. The interface is honest that this is not guaranteed in general | source-verified | Pass for this source |
| 8 | Effective: quality multiplier direction | better source tightens precision | `adviceQualityMultiplier` returns a *quality* (higher is better: `accuracy-bias`, conflict x0.9) but the handler multiplies it into a chain where lower means *less noise* and `adviceObservation` multiplies the band by the same number. At truth 100 the 0.72-accuracy `farm_lender` publishes band 42.5 versus `neighbour_coffee` 40.5 | source-verified | **Fail - NC-11** |
| 9 | Effective: noise independent per read | topic/subject addressed | the draw coordinate contains year, phase, source id, day - **not topic or subject**, so two topics read from `neighbour_coffee` in one phase share the exact same draw | source-verified | **Fail - NC-21** |
| 10 | Effective: delivered signal keeps request-time noise/fidelity | no caller values | `advanceAdviceNight` calls `adviceObservation(request.sourceId, grounded.truth, request.noise, request.fidelity)` from the persisted request | source-verified | Pass |

## Derived arithmetic (noise, band, direction)

For `neighbour_coffee` on the canonical opening with no sensors, subscriptions or knowledge flags:

```
adviceQualityMultiplier = clamp(0.55 - 0.08) = 0.47
sensorMultiplier = 1 (no weather station / market terminal)
subscriptionMultiplier = 1 (no catalog subscription covers neighbour_coffee)
knowledge multiplier = 1 (no flags)
fidelity = 0.47
staleness = 1 + 1*0.15 = 1.15
noise in 0.47 * 1.15 * [-1, 1] = [-0.5405, 0.5405]
value  = truth * 1.08 + noise * 0.45 * |truth|
       = truth * (1.08 + 0.45*noise)  in  [0.8368, 1.3232] * truth
errorBand = ceil(0.53 * max(1,|value|) * 1.5 * 0.47 * 4) / 4 = ceil(1.4946 * |value|) / 4
```

Paying for a sensor or subscription would lower the multiplier and therefore both the noise and the
band; a better *source* would raise it - that is the polarity defect (NC-11), not a sensor defect.

## Full trace

- **Public tool / action and exact schema:** `get_advice` (`info-advice.ts`).
- **Registration and availability predicate:** one entry, phase `'*'`, no state predicate.
- **Handler:** `info-advice.ts` - computes fidelity from sensors, subscriptions, quality and knowledge
  flags; draws noise; calls `adviceObservation`; stores an `AdviceRead`; stages a pending request.
- **Engine mutation:** `src/farmbench/engine/info-network.ts#adviceObservation`,
  `#adviceBiasScore`, `#adviceConflictDiscount`, `#adviceQualityMultiplier`,
  `#MIN_ADVICE_ERROR_BAND_MULTIPLIER`; `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`;
  `src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier`.
- **Scheduler / Night caller:** `src/farmbench/engine/market-advice.ts#advanceAdviceNight` re-derives
  the delivered observation from the persisted request.
- **Persisted state and invariants:** `AdviceRead.value/errorBand` on
  `extendedSystems.infoNetwork.adviceReads` (bounded 16), validated by `assertInfoNetworkExtendedState`
  (finite value, non-negative finite band); `PendingAdviceRequest.noise/fidelity` validated finite by
  `assertAdviceState`.
- **Observation / alert:** reads publish accuracy/bias as a confidence label only
  (`src/farmbench/engine/observe-alerts.ts#adviceConfidenceLabel`, bands 0.8/0.65); no surface recomputes
  accuracy from outcomes.
- **Ledger / NAV settlement:** none.
- **Exact source symbols:** as listed above plus `src/farmbench/core/rng.ts#uniform`, `#RNG_STREAMS`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The read is genuinely seeded, bounded and noisy, the bias enters, and the 0.15 band floor is
respected. Two things are not what the published profile says: `accuracy` is a noise scale rather than
the directional hit probability it is documented as (NC-07), and the quality term is applied with
inverted polarity so a better source gets a wider band (NC-11). A third defect - one draw shared by all
topics of a source in a phase - weakens the independence of repeated reads (NC-21).
