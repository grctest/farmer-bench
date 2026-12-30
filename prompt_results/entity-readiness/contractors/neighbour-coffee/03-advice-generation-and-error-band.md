# Stage 3 — Advice generation and error band

Verify `adviceObservation` / `adviceQualityMultiplier` draw a seeded, bounded
noisy recommendation with the published accuracy and bias, and that
`MIN_ADVICE_ERROR_BAND_MULTIPLIER` is respected.

Evidence class for every claim on this page: **source-verified**. No runtime
probe.

## Result

**Partially functional.** The read is seeded, bounded, and the error band
respects the 0.15 floor and is derived from published parameters only (no truth
leak). However the published **accuracy is not a directional probability** — it
enters only as the noise spread `1 - accuracy`, so the realized direction is
bias-dominated (`NC-07`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Seeded draw | pass | handler noise: `uniform(seed, 'advice', state.clock.day, rngPhaseCoordinate(yearIndex, phase, 'advice', sourceId), 0) * 2 - 1`, scaled by `fidelityMultiplier * stalenessMultiplier` (`info-advice.ts` lines 618-635); the per-day phase coordinate makes the draw phase-independent for the same day |
| Bounded noise | pass | raw uniform in [-1,1]; fidelity clamped to `[0.15, 1]` (`info-advice.ts` ~line 604); `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` applied again inside `adviceObservation` |
| Published accuracy/bias shape the read | pass | `adviceObservation` (`info-network.ts` line 432): `value = truth*(1+bias) + noise*(1-accuracy)*|truth|` (zero truth uses scale 1) |
| Coarse band from published parameters | pass | `bound = (|bias| + (1-accuracy)) * max(1,|value|) * 1.5 * fidelity`; `errorBand = ceil(bound*4)/4`; never the realized `|value - truth|` |
| No truth / noise leak | pass | `AdviceObservation` has no `truth`/`error`; committed-artifact `tests/unit/tools/info-observation-honesty.test.ts` asserts `value ± errorBand` cannot reconstruct truth |
| Quality multiplier | pass | `adviceQualityMultiplier('neighbour_coffee')` = round((0.55-0.08)*1*1000)/1000 = **0.47**; conflict discount 1 because `sellsRecommendation=false` |
| `MIN_ADVICE_ERROR_BAND_MULTIPLIER` respected | pass | floor applied in both `adviceObservation` and the handler's `fidelityMultiplier` clamp; `MIN_ADVICE_ERROR_BAND_MULTIPLIER` is exported and referenced only by `info-network.ts` |
| Accuracy bounds realized direction | **fail** | `accuracy` never selects a truthful/falseful direction; a continuous draw sets the sign. For `neighbour_coffee` base fidelity 0.47 and staleness 1.15: `noise = raw*0.47*1.15`, so `value/truth = 1.08 + raw*0.2432`. Since noise amplitude 0.2432 > bias 0.08, `value > truth` for ~66% of draws, not 55% (**NC-07**) |
| Bounded band inflation | pass | for `truth=100` the band is ≈ 40.5 (≈37.5% of value), i.e. deliberately coarse; `adviceQualityMultiplier` cannot widen it past the raw accuracy spread |

## Worked arithmetic (source-derived)

`truth = 100`, `neighbour_coffee`, no sensors/subs/knowledge flags, 1-day lag:

- `fidelity = 0.47`; `staleness = 1.15`; `noise = raw * 0.5405`.
- `value = 108 + raw * 24.32` → range `[83.68, 132.32]`.
- `errorBand = ceil(0.53 * |value| * 1.5 * 0.47 * 4)/4 = ceil(0.374 * |value|)`,
  e.g. 40.5 at value 108.
- Sign of `(value - truth)` is negative only when `raw < -0.329`; P(above truth)
  ≈ 66%.

## Call trace (source-verified)

1. `get_advice` → `adviceQualityMultiplier(source.id)` = 0.47.
2. `fidelityMultiplier = max(0.15, min(1, sensor * subscription * quality * adjustedRiskRate(1, flags)))`.
3. noise computed from the `advice` RNG stream.
4. `adviceObservation(source.id, truth, noise, fidelityMultiplier)` returns
   `{sourceId, kind, value, errorBand, accuracy: 0.55, bias: 0.08, conflictOfInterest: false}`.
5. `AdviceRead` persists the same `value`/`errorBand`.
6. On delivery (`advanceAdviceNight`) `adviceObservation` is re-run with the
   captured `noise` and `fidelity` against the snapshot truth.

## Findings

- `NC-07` (High) — published accuracy does not bound realized direction.
- `NC-06` (resolved) — hidden-truth band floor / `value ± errorBand` leak: now
  resolved (documented in findings-and-fixes.md).

