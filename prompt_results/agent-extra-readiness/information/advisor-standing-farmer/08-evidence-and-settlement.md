# Stage 8 — Evidence and settlement

Does the standing band change cash or state through advice, or is it display-only?

## What works

- `get_standing` output is derived from real financial state and is reproducible from it (`observe.ts:1336-1350`); it is an observable signal even if inert. **[source-verified]**

## What is broken / missing

- Source-verified conclusion: **display-only**. `standingRating` is consumed solely by `get_standing`; `advisorAdvice` is consumed solely by `get_advice` with no standing input; neither feeds settlement. A `--seed 1` variation of debt (to move the band) cannot change cash, NAV or a work order through advice. **[source-verified]**
- No runtime probe run (`bun` unavailable), so this is a caller-chain conclusion, not an observed diff. **[environment-verified]**

## Fix

Add a `--seed 1` scripted probe that alters `operatingLineCents`/`debtCents` to move the band, calls `get_advice`, and asserts a changed weighting field plus a downstream work-order delta; gate the seam in validity evidence if the docs promise live trust weighting.
