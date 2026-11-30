# Stage 5 — Profit

**Verdict: The bushel loss reaches cash/NAV; a paired fixed-seed counterfactual is not published for this lens.**

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` cites `scoring.ts#environmentalQualityBreakdown` and `runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses` as the value/counterfactual authorities.

## What works

- [source-verified] The Night shrink posting reduces lot quantity and value (`market-system.ts:437-451`) and `computeNav` (`scoring.ts:757`) counts inventory value, so an aerated counterfactual keeps more bushels and value.
- [source-verified] `environmentalLensCounterfactual` (`lifecycle-drivers-environmental.ts:121-145`) can compare two arms on one opening state; `lensSpec`/`cropLens` helpers exist (`:227`, `:444`).

## What is broken or missing for the agent

- [source-verified] No lens id for `silo-heating-warm-wet-grain-farmer` is registered among the 134 published ids in `lifecycle-drivers-environmental.ts`; `lensCounterfactualSpec` would throw (S-03).
- [source-verified] The event gate the prompt expects to "match the risk predicate" is not executable (S-02), so a run cannot demonstrate a rolled heating event versus an aerated arm.

## How to fix

- Add a storage lens spec with a warm-wet control arm and an aerated careful arm, asserting the careful arm's NAV/cash ordering on seed 1 (S-03); implement the event roll before using it as evidence (S-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Bushels settle once; no paired lens (Low) remains open.
