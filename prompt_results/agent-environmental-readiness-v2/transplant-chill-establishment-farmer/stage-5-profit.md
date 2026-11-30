# Stage 5 — Profit

**Verdict: Cash/NAV consequence is real; the fixed-seed counterfactual is missing.**

## Design intent

`lat.md/enterprise-economics.md#Ancillary income` covers nursery batch value; `lat.md/environmental-systems.md#Environmental readiness integration` cites paired careful-vs-neglect counterfactuals.

## What works

- [source-verified] Raising a batch posts a real cash debit (`transplants.ts:169-188`); the hand-off bonus changes harvest yield/grade and therefore sale proceeds and `computeNav` (`scoring.ts:757`).
- [source-verified] The counterfactual machinery (`lensCounterfactualSpec`, `cropLens` at `lifecycle-drivers-environmental.ts:444-453,1750-1757`) can run two arms from one opening state.

## What is broken or missing for the agent

- [source-verified] `transplant-chill-establishment-farmer` is absent from the 134 registered lens ids; the paired cold-vs-warm seed-1 result is not published (T-03).
- [source-verified] Because the factor ignores regime (T-01), even a future counterfactual could compare against the wrong night temperature unless that seam is fixed first.

## How to fix

- Add a `cropLens` spec whose careful arm transplants on a warm seeded night and control arm on the cold night, asserting positive NAV/cash delta; fix T-01 before publishing it (T-03).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Bonus reaches NAV; no paired lens (Medium) remains open.
