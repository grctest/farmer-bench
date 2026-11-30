# Stage 7 — Profit

Purpose: check profit consequences are real. **Verdict: working**

## Design intent

Counterfactual lens present `[committed-artifact]`.

## Source verification

- `lifecycle-drivers-environmental.ts:847` lens `seasonal-predation-farmer` `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.

## What works

Head losses change realized herd value.

## What is broken or missing for an AI agent

F2/F4 are observability gaps, not profit gaps.

## How to fix

Prioritize F2 and F4.

## Evidence

`[source-verified]` + `[committed-artifact]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: A fixed-seed year rewards guarding and punishes exposure. Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`. Leading caveat: [Medium] two divergent risk projections remain and realized loss is not attributed in observation.
