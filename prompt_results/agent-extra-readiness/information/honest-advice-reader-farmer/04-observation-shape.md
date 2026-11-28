# Stage 4 — Observation shape

`AdviceObservation` publishes value + coarse band + published parameters; hidden truth and realized error are concealed. **Works.** [source-verified] [runtime-probed]

- Fields: `sourceId, kind, value, errorBand, accuracy, bias, conflictOfInterest` — `src/farmbench/engine/info-network.ts:290-303`.
- `errorBand` is `ceil(bound*4)/4` from `(|bias| + (1-accuracy)) * max(1,|rounded|) * 1.5 * fidelity`, floored by `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` — `info-network.ts:270-276,328-344`. It explicitly does **not** use `|rounded - truth|` (comment at `:333-334`).
- Runtime probe `adviceObservation('neighbour_coffee', 123.45, 0.9, 1)` → keys `accuracy,bias,conflictOfInterest,errorBand,kind,sourceId,value`; payload `value 183.32, errorBand 145.75`. No truth/noise field. [runtime-probed]
- Design intent: `lat.md/information-programs.md#Advice and rumours` states the band is in 0.25-unit buckets from published parameters. [committed-artifact]
