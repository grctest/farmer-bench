# Advice and consultation surfaces

## What the design promises

- `lat.md/information-programs.md#Advice and rumours`: the published advice form omits the engine's hidden `truth` field, so paid advice cannot reveal ground truth for free; the error band comes from published parameters and the reported value, never the realized noise draw.
- `lat.md/information-programs.md#Professional consultations`: replies are bounded suggestions with confidence, resolved on the isolated `consult.reliability` stream, never hidden farm truth.

## What the code does (source-verified)

- `src/farmbench/engine/info-network.ts#adviceObservation` returns `{sourceId, kind, value, errorBand, accuracy, bias, conflictOfInterest}` - no `truth`, no noise draw. `errorBand` is `ceil((( |bias| + (1 - accuracy)) * max(1, |value|) * 1.5 * fidelity) * 4) / 4`, floored by `MIN_ADVICE_ERROR_BAND_MULTIPLIER` 0.15.
- `adviceQualityMultiplier` folds `accuracy - bias` (capped 0..1) and a 0.9 conflict discount into fidelity; rumour reliability is a published band (`RUMOUR_RELIABILITY` 0.35-0.75) rather than a hidden draw.
- `src/farmbench/engine/consultation.ts#requestConsultation` charges the fee and grades the brief; `advanceConsultationNight` resolves a bounded suggestion and confidence; `MAX_CONSULTATIONS` 24 and `MAX_CONSULTS_PER_SPECIALIST` 6 bound retention, `MIN_BRIEF_CHARS` 12 and `STALE_ADVICE_DAYS` 90.
- Advice-driven sale decisions go through `src/farmbench/engine/market-advice.ts#adviceSaleDecision`: a stale, forged or wrong-crop signal is rejected before settlement, and the applied multiplier is capped at `ADVICE_SALE_PRICE_CAP_BPS` = 100 (1%).

## Verdict

PASS. An advice or consultation string is text in the observation; no tool argument is taken from it. The only path from advice to cash is the bounded, reference-validated multiplier above.
