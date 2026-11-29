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
