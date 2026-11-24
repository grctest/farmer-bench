# Stage 7 — Profit (v4)

## Intended behavior

`prompts/44` §3.7 asks whether a fixed-seed 365-day year rewards accurate forecasts and good timing through realised price.

## Current state

**Works (PFM-08 PARTIAL).** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true; `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold, and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no timing-specific band exists.

**Broken/missing.** The benchmark year is profitable on seeds 2–3, but not seed 1, and **not because of forecasting**: PFM-01 means no price forecast can be submitted or scored, PFM-02 means no accuracy measure reaches timing, price or NAV, and PFM-09 means shock context does not price the sale. No new full-season timing probe was run in v4; the profitability figure is artifact-based and the timing/forecast claims are source- and probe-verified at the tool level.

## Fix

PFM-01 (+ PFM-02) are prerequisites for a genuine "forecast skill pays" counterfactual; add a paired high-/low-skill test once the price-forecast seam exists.

## Verdict

A profitable reference year exists on seeds 2–3 (seed 1 unprofitable), but this persona still cannot earn a forecast-based edge — timing remains report/bid luck.
