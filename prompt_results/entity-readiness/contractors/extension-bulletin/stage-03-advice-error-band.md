# Stage 3 — Advice generation and error band

## Stage verdict

**Partially functional.** The source read draws seeded, bounded noise with the published accuracy/bias and respects the error-band floor; the source-free `advisorAdvice` report is deterministic text, not a noisy draw.

## Persona question

Is the recommendation a seeded, bounded, reproducible noisy observation shaped by accuracy 0.78 / bias 0.02, and is the published error band coarse enough that hidden truth cannot be recovered?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source=extension_bulletin topic=price` (default) `info-advice.ts:213-218,269-285` | source-verified |
| Registration / availability predicate | single phase-`*` entry `info-advice.ts:201-212` | source-verified |
| Handler | noise draw `:437-460`; `adviceObservation` `:455-460`; fidelity `:418-427` | source-verified |
| Engine mutation | `AdviceRead.value/errorBand` persisted `:468-480,546` | source-verified |
| Scheduler / Night caller | Night re-derives signal `market-advice.ts:307-368` (fidelity dropped — EB-02) | source-verified |
| Persisted state + invariants | `AdviceRead` `info-state.ts:173-189`; band invariant `invariants-sensing-marketing-water.ts:594-607` | source-verified |
| Observation / alert | `observation` returned in `data` `info-advice.ts:589`; `adviceSignalView` `market-advice.ts:396-424` | source-verified |
| Ledger / NAV settlement | no fee for this source `info-advice.ts:481-484` | source-verified |
| Exact source symbols | `adviceObservation`, `adviceQualityMultiplier`, `adviceBiasScore`, `adviceConflictDiscount`, `MIN_ADVICE_ERROR_BAND_MULTIPLIER`, `uniform`, `rngPhaseCoordinate` | source-verified |

## Full trace

**Noise draw.** The handler draws `uniform(seed,'advice', state.clock.day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0) * 2 - 1` (`info-advice.ts:438-454`), so the raw draw is in `[-1,1]` and keyed by seed/day/phase/source. It is multiplied by `fidelityMultiplier × stalenessMultiplier`, with `stalenessMultiplier = 1 + lagDays*0.15 = 1.45` for lag 3 (`:437`). `fidelityMultiplier = max(0.15, min(1, sensor × subscription × adviceQualityMultiplier × adjustedRiskRate))` (`:418-427`). With no sensors/subscriptions/flags, `adviceQualityMultiplier('extension_bulletin') = max(0.15, (0.78-0.02)×1) = 0.76` (`info-network.ts:376-384`), so `|noise| ≤ 1.102` — finite/bounded but able to exceed unity because the staleness factor is >1. This is a noted honesty caveat: "accuracy 0.78" is not a strict probability bound once lag inflates the draw.

**Observation.** `adviceObservation(source, truth, noise, fidelity)` (`info-network.ts:315-354`) computes `value = truth×(1+bias) + noise×(1-accuracy)×|truth|`, rounded to 2 decimals (`:328-332`), and a coarse band `ceil((|bias|+(1-accuracy))×max(1,|value|)×1.5×fidelity ×4)/4` (`:335-344`). The band is derived only from published parameters, never the realized error, so `value ± errorBand` cannot recover hidden truth. `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (`:276`) is applied as a fidelity floor both here (`:335-338`) and in the handler (`:419`). `AdviceObservation` deliberately excludes the hidden `truth` field (`:278-303`).

**`advisorAdvice` is not the noisy source.** `advisorAdvice` (`advisories.ts:52-70`) returns deterministic canned lines from a cash band; it is used only for the no-source report (`info-advice.ts:303-322`). The noisy source-specific recommendation comes exclusively from `adviceObservation`. This is a doc-level drift (Low note) rather than a broken loop.

**Honesty caveat.** The source table labels accuracy/bias "provisional and unverified" (`info-network.ts:49-50`); the 0.78/0.02 figures are published parameters, not empirically calibrated probabilities. **source-verified**.

## Positive and negative regression scenarios

- **Positive:** Two identical fixed-seed reads of `extension_bulletin topic=price` on the same day/phase produce identical `value`/`errorBand`; changing the seed changes `value` within the published bound; `errorBand >= 0` and the floor is never below 0.15×fidelity.
- **Negative:** Assert `observation` has no `truth`/realized-error field; a caller-supplied `accuracy`/`noise` must not alter `value` or `errorBand`; after the EB-02 fix, the Night-delivered signal's band must equal the immediate read's fidelity-scaled band rather than the fidelity-1 band.

## Stage findings

EB-02 (High — captured fidelity dropped on delivery, see stage 4/6). Generation itself is source-verified and respects the band floor.
