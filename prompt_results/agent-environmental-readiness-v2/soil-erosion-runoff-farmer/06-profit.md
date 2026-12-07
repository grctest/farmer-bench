# Stage 6 — Profit

Does a fixed-seed 365-day year make erosion and runoff costly, or is the externality cosmetic?

## What works

- Erosion reaches both nutrient pools and yield, and runoff reaches standing through complaints, so the externality has real cost channels.
- Cover/tillage choices are priced and persisted, so a conservation strategy is expressible.

## What is broken or missing for an AI agent

- **The persona profit lens is a soil-fertility proxy.** `soil-erosion-runoff-farmer` is a `soilLens` over `soil.organicMatterPct + N` with arms `['conserved', 'eroded']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:789-795`). It changes starting soil nutrients, not cover, tillage, slope or rain, so the NAV delta cannot be attributed to erosion management. (High, F-1.)
- The published reference year is unprofitable on seeds 1–3 (`README.md`), so no profit-positive conservation strategy is demonstrated.

## Verdict

The mechanics are live, but the scored counterfactual does not isolate the erosion edge. As with the other environmental personas, the "conserved" arm is a soil pool swap rather than a management choice.
