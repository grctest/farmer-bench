# Stage 7 — Profit

Purpose: check profit consequences are not cosmetic. **Verdict: working**

## Design intent

Counterfactual lens present `[committed-artifact]`; `lat.md/enterprise-economics.md`.

## Source verification

- `lifecycle-drivers-environmental.ts:826` lens `heat-milk-cold-chain-farmer` `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.

## What works

Heat-driven dumps reduce settled cash; protection preserves it.

## What is broken or missing for an AI agent

F1/F2 can distort decisions, but profit itself is consequential.

## How to fix

Prioritize F1 and F2.

## Evidence

`[source-verified]` + `[committed-artifact]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: A fixed-seed year rewards cold-chain management through realized milk revenue. Governing symbols re-verified in `src/`: `headWeightedTankTempC`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `headWeightedTankTempC` has no live caller yet, so the status dump share is still binary and no action ends a cooler failure.
