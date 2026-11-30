# Stage 3 — Storage composition

Purpose: check the index is real math, not a label. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather` (warm wet holding). [committed-artifact]

## Source verification

- `drying.ts:751-795` bounded index; catalog profile coefficient from grain-handling.json (`mycotoxinCoefficientForProfile:723-743`).
- `crop-quality.ts:1546-1557` field-risk floor.

## Runtime probe

- Oats profile safe 13%/test weight 32 -> coefficient ~0.036 vs base 0.02; index 48 -> ~86. [runtime-probed]

## What works

Aeration can only lower realized moisture and both field and storage paths use one composition authority.

## What is broken or missing for an AI agent

Readout/spot paths do not use the profile (H1/M2).

## How to fix

Route them through `effectiveGradeForLot` (H1/M2).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: mycotoxinRiskIndex composes moisture, temperature and hours into a bounded index.
