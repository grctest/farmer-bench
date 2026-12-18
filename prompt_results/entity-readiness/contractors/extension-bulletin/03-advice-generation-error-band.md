# Stage 3 - Advice generation and error band

Configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, 365 days / 1,460 ticks. No runtime probe; arithmetic is source-derived from published parameters.

## Question

Do `advisorAdvice`/`adviceObservation` and `adviceQualityMultiplier` draw a seeded, bounded noisy recommendation with the published accuracy and bias, and is `MIN_ADVICE_ERROR_BAND_MULTIPLIER` respected?

## Evidence matrix

| Claim | Evidence class | Evidence | Status |
|---|---|---|---|
| The advice draw is seeded and stream-isolated | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 581-597: `uniform(seed, 'advice', clock.day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0)`; `'advice'` is registered in `src/farmbench/core/rng.ts#RNG_STREAMS` (line 22) | Pass |
| The draw is bounded | source-verified | `noise = (U*2-1) * fidelity * staleness`, `U in [0,1)`, `fidelity in [0.15,1]`, `staleness = 1.45` at lag 3 | Bounded to ±1.102 for extension at maximum fidelity |
| The published bias enters the value | source-verified | `src/farmbench/engine/info-network.ts#adviceObservation` line 444-446: `value = truth*(1+bias) + noise*spread*|truth|` | Pass |
| The published accuracy enters the value | source-verified | same: `spread = 1 - accuracy` (0.22 for extension) | Pass as a noise width |
| `accuracy` is realized as a directional hit probability | source-verified | `AdviceSource.accuracy` is documented as "Published probability that the source's read is directionally right" (`info-network.ts` lines 25-26); no draw or clamp implements a probability (the only uses are `1 - accuracy` and `accuracy - bias`) | **Not implemented** (EXT-04) |
| `adviceQualityMultiplier` folds accuracy, bias and conflict | source-verified | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` lines 490-498: `max(0.15, min(1, round((accuracy-bias)*conflict*1000)/1000))`; extension = 0.76 | Pass |
| The band floor is respected | source-verified | `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` = 0.15 (line 402); `fidelity = max(0.15, min(1, ...))` (lines 449-452) | Pass |
| The band is derived from published parameters, never the realized draw | source-verified | lines 453-458: `(bias + spread) * max(1,|rounded|) * 1.5 * fidelity`, rounded up to 0.25 buckets | Pass |
| The band is an upper bound on realized error | source-verified | arithmetic below | **No at the fidelity floor** (EXT-10) |

## Source-derived arithmetic (extension bulletin)

- `spread = 1 - 0.78 = 0.22`; `bias = 0.02`; `lag = 3`; `staleness = 1 + 3*0.15 = 1.45`.
- `adviceQualityMultiplier = 0.78 - 0.02 = 0.76` (conflict discount 1 because `sellsRecommendation` is false).
- Maximum fidelity for this source is 0.76 (no sensor or subscription can exceed 1, so `fidelity = 0.76 * sensor * subscription * knowledge <= 0.76`).
- Realized error share at fidelity 0.76 (worst draw): `0.02 + 1.45 * 0.76 * 0.22 = 0.26244`.
- Published band share at fidelity 0.76: `(0.02 + 0.22) * 1.5 * 0.76 = 0.2736`. Band >= worst error at the source's own maximum fidelity.
- At the 0.15 fidelity floor (reachable by stacking hardware/knowledge): worst error share `0.02 + 1.45*0.15*0.22 = 0.06785`; band share `0.24*1.5*0.15 = 0.054`. The advertised scale is smaller than the possible error.
- The read is above truth with probability `P(noise > -bias/spread)`. At the 0.76 maximum that is `P(U > -0.0909/1.102) = 0.541`, independent of the claimed 0.78 accuracy.

## Full trace

- **Public tool/action and exact schema**: `get_advice` (stage 1 schema), source-specific read.
- **Registration and availability predicate**: one entry, phase `*`.
- **Handler**: `infoAdviceToolEntries` invoke; `adviceQualityMultiplier` (info-advice.ts 557-569), `adviceObservation` (598-603).
- **Engine mutation**: `adviceReads` via `recordAdviceRead` (info-state.ts 238-245); optional pending request.
- **Scheduler/Night caller**: none for the read; `advanceAdviceNight` for delivery.
- **Persisted state and invariants**: `AdviceRead.value`/`errorBand` in `infoNetwork.adviceReads`; `assertAdviceState` does not validate read fields (only pending requests and counters).
- **Observation/alert**: `observe.ts` advice read rows publish accuracy, bias and a confidence label (`adviceConfidenceLabel`).
- **Ledger/NAV settlement**: no direct posting for extension; the read's value feeds the optional `sell_spot` multiplier (stage 4).
- **Exact source symbols**: `adviceObservation`, `adviceBiasScore`, `adviceConflictDiscount`, `adviceQualityMultiplier`, `MIN_ADVICE_ERROR_BAND_MULTIPLIER`, `AdviceObservation`.

## Verdict

**Partially functional**: the read is seeded, bounded, persisted and uses both published numbers, and the 0.15 floor is respected. But `accuracy` never behaves as the documented directional probability (EXT-04), and at the fidelity floor the published scale can be narrower than the realized error (EXT-10).
