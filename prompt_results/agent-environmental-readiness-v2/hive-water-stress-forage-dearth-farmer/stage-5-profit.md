# Stage 5 — Profit

**Verdict: Honey/health consequences reach NAV; no paired counterfactual is published.**

## Design intent

`lat.md/enterprise-economics.md#Apiary quality` describes honey grade/value; `lat.md/environmental-systems.md#Environmental readiness integration` cites paired lens counterfactuals.

## What works

- [source-verified] `apiary-quality.ts` grades honey from colony state (health, forage, drought) and the sale path settles the honey lot at grade-derived value; `computeNav` (`scoring.ts:757`) includes apiary/inventory value, so dehydration reduces NAV.
- [source-verified] Paired-arm machinery exists (`lifecycle-drivers-environmental.ts:121-145`).

## What is broken or missing for the agent

- [source-verified] `hive-water-stress-forage-dearth-farmer` is absent from the 134 registered lens ids; no committed seed-1 result compares a watered arm with a dehydrated one (H-04).
- [source-verified] Because the refill is free (H-01), even a future counterfactual would show only upside with no water cost, which would overstate the edge.

## How to fix

- Add a `cropLens`/`lensSpec` for a hot dry period, with careful arm watering nightly and control arm not; assert NAV/honey/colonial-health ordering after pricing the water action (H-04/H-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Stress reaches honey value; no paired lens (Medium) remains open.
