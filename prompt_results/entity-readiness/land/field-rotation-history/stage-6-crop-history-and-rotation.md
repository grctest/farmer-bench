# Stage 6 — Crop history and rotation memory (field history)

Verdict: **Partially functional** [source-verified].

- `rotationAcceptance` never refuses but returns a 0.7-floored `penaltyFactor` (0.12·gap + 0.04/yr consecutive, capped 0.15); `rotationDiversityIndex` is 0..1 or `undefined` on empty; `plantingRotationQuality` and `ROTATION_INTERVAL_YEARS` feed the next planting.
- Continuous corn is penalised and legume predecessor credit exists (`legumePredecessorQualityCredit`).
- **Gap FH-A (High)**: on zoned realism fields the same history penalty is applied twice (`refinedRotationQualityFactor` × `zonedRotationPenaltyFactor` at `agronomy.ts:2038-2042`).
- Trace: `field-history.ts`, `crop-quality.ts:643`, `agronomy.ts:2038`.
