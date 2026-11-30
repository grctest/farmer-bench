# Stage 7 — Profit

Purpose: check drought survival is consequential. **Verdict: working**

## Design intent

Counterfactual lens present `[committed-artifact]`; `lat.md/events-markets.md#Events`:25.

## Source verification

- `lifecycle-drivers-environmental.ts:834` lens `drought-pasture-failure-livestock-farmer` `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.

## What works

Mortality and aid change realized value.

## What is broken or missing for an AI agent

F1/F2 can distort the agent's drought assessment.

## How to fix

Close F1 and F2.

## Evidence

`[source-verified]` + `[committed-artifact]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: A fixed-seed year rewards preparation and aid through survival and settled cash. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `get_herd_status` still uses regime-only drought and the water-shortfall notice ignores the 1.5x multiplier.
