# Findings and fixes — honest advice reader (current source)

Severity-ranked. Every finding cites a file/symbol with a live-caller chain or fixed-seed probe. `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

## F1 — HIGH: `heatRisk` publishes an exact threshold bit of hidden weather truth

`get_advice topic=heat` returns `heatRisk: hot >= 32` where `hot` is the exact `dailyWeather(seed, day).tMaxC`, outside the `AdviceObservation` sanitizer. A sharp agent can bracket the concealed daily maximum using repeated threshold queries. [source-verified]

- Evidence: `src/farmbench/tools/registry/info-advice.ts:85-86,119-124` sets truth and topicData; `:624` spreads `weather.topicData` into the tool result. Contrast `adviceObservation` at `src/farmbench/engine/info-network.ts:315-354`, which is the documented "only advice-read shape". `lat.md/information-programs.md#Advice and rumours` promises hidden truth is omitted. [committed-artifact]
- Fix: derive `heatRisk` from the sanitized `observation.value` (the noisy read), or remove it and let the agent threshold `observation.value` itself; never publish a function of raw `truth`. Route all `topicData` through the same perturbation authority.
- Verified fixed? No.

## F2 — LOW: non-observation fields bypass the sanitized shape

`subjectId`, `standingBand` and other `weather.topicData` fields (storm/frost booleans) reach the tool result outside `AdviceObservation` (`info-advice.ts:618-625`). They are state-derived rather than exact hidden advice truth, but they widen the surface beyond the documented contract and create future leak paths. [source-verified]

- Fix: wrap these in a separate explicitly-non-hidden `publishedExtras` object with a doc comment, or gate them behind the same perturbation helper; add an assertion in tests that `get_advice` data has no field derived from un-perturbed `truth`.
- Verified fixed? No.

## F3 — LOW: published error band is a loose upper bound, not a usable interval

Probe shows `errorBand 145.75` for a realized error of `≈59.87` (`adviceObservation('neighbour_coffee',123.45,0.9,1)`). The coarseness is intentional to prevent reconstruction, but the "accuracy/bias" read is nearly useless as an uncertainty estimate, which weakens decision value for an honest agent. [runtime-probed] [committed-artifact]

- Evidence: `info-network.ts:328-344` (1.5× bound, 0.25-unit ceiling, 0.15 floor); `lat.md/information-programs.md#Advice and rumours` documents the coarse bucket. [committed-artifact]
- Fix: publish a separate coarse confidence band (e.g., 0.25-bucket tier) derived from the same published parameters but calibrated to the realized error distribution, while keeping `errorBand` as the anti-reconstruction bound. Do not tighten toward the realized draw.
- Verified fixed? No — documented tradeoff, not a correctness defect.

## Now-fixed items (previous suspected seams resolved against current source)

- **Exact-error reconstruction is gone:** `adviceObservation` publishes a rounded bucketed band, never `|rounded - truth|` (`info-network.ts:333-344`); probe keys contain no truth/noise. [runtime-probed]
- **Hidden truth is not persisted on reads/signals:** `AdviceRead` stores value/errorBand (`info-advice.ts:499-511`); delivered `PriceSignal` stores only the sanitized `observation` (`market-advice.ts:340-358`). [source-verified]
- **All eight sources are redacted:** catalog lookup resolves through `adviceSource` then `adviceObservation` (`info-network.ts:137-145,315-354`); probe `SOURCES 8`. [runtime-probed]
- **Bias/conflict helpers are live:** `adviceQualityMultiplier` consumed at `info-advice.ts:451` and `quote.ts:71`. [source-verified]
- **Tool is exposed and deterministic:** `infoAdviceToolEntries` at `registry.ts:135`; seed fallback at `info-advice.ts:399-400`. [source-verified]
