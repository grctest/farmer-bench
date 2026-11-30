# Stage 5 — Profit

**Verdict: Revenue consequence exists; no paired counterfactual is published.**

## Design intent

`lat.md/enterprise-economics.md#Chains and sale paths` covers how egg grade reaches cash; `lat.md/environmental-systems.md#Environmental readiness integration` cites paired counterfactuals.

## What works

- [source-verified] Egg lots settle through engine-controlled sale paths and shell quality feeds the grade (`poultry.ts:445`, `housing.ts#eggPremiumMultiplierFor`); `computeNav` (`scoring.ts:757`) values remaining product lots, so maintained lighting earns more than short-day lighting on the same seed.
- [source-verified] Paired-arm machinery exists (`lifecycle-drivers-environmental.ts:121-145`).

## What is broken or missing for the agent

- [source-verified] `layer-photoperiod-egg-output-farmer` is not among the 134 registered lens ids; no committed seed-1 result prices maintained vs short-day lighting or the molt suppression (L-03).
- [source-verified] Once L-02 is priced, the counterfactual must include lighting cost, not just egg revenue.

## How to fix

- Add a `lensSpec` with a maintained-14 h careful arm and a short-day control arm (plus a molt arm), asserting NAV/cash ordering after lighting cost is posted (L-03/L-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Egg lot settles via market-system.ts/computeNav; no paired lens (Medium) remains open.
