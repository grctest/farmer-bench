# Stage 6 - Bias and conflict

Verdict: **works**. The bias/conflict/quality helpers only adjust opinion and
the published fidelity, never a ground-truth value.

## What the stage promises

Bias, conflict and quality helpers adjust opinion; they must not leak a
ground-truth value.

## What the code does

- `src/farmbench/engine/info-network.ts#adviceBiasScore` (487-492) clamps
  `accuracy - bias` into 0..1 - a scalar quality score over published fields.
- `src/farmbench/engine/info-network.ts#adviceConflictDiscount` (495-498)
  returns 0.9 for input-selling sources, else 1, from the published
  `sellsRecommendation` flag.
- `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` (506-514)
  folds both into a 0.15..1 multiplier.
- Live callers: `src/farmbench/tools/registry/info-advice.ts:565` (multiplies
  into `fidelityMultiplier`) and `src/farmbench/engine/quote.ts:72` (quote
  fidelity). `adviceBiasScore`/`adviceConflictDiscount` are also re-exported on
  the public API (`src/farmbench/public/engine.ts:271-272`).
- The multiplier only narrows the published band and the noise scale; it never
  reads or returns truth.

## What works

- All three helpers are pure functions of published catalog fields.
- The conflict flag is published as `conflictOfInterest` in the observation and
  the response (info-network.ts:430-432; info-advice.ts:768).
- The fidelity actually used is echoed (`observationFidelity`, info-advice.ts:772),
  so the agent can attribute precision changes to published hardware/quality.

## Notes

- Runtime: **not re-probed**.
