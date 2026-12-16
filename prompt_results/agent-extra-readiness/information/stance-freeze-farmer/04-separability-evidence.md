# Stage 4 — Separability evidence

Question: does `buildStanceSeparabilityReport` produce a measured separability verdict, not a prose claim?

## What works

- `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` computes a real measurement: feature spread over 18 conduct features, distinct signatures via JSON grouping, `separabilityPct = round(distinct/samples*100)`, `separable = pct >= SEPARABILITY_THRESHOLD_PCT (50)`, plus duplicate stance groups (source-verified, lines 504–540).
- `PERSONA_FALSIFICATION_REPORT` consumes it and exposes `falsifiable` requiring `separable && evaluated > 0 && unevaluated === 0 && falsified === 0` (lines 545–600).

## What is broken or missing

- No production caller. `buildStanceSeparabilityReport` is called only by `tests/unit/engine/conduct-probes.test.ts` (line 99); `PERSONA_FALSIFICATION_REPORT` has no caller at all. The only export path is `src/farmbench/public/ops-runner.ts` (line 11). So the measured verdict is never produced for a real season (F1).
- A report with fewer than two samples throws, and the threshold is a boolean field, not an enforced gate (F4).

## Evidence

- Source-verified: `conduct.ts` lines 504–600; grep across `src`, `tests`, `scripts`.
