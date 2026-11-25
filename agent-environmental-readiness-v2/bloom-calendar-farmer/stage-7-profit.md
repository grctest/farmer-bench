# Stage 7 — Profit (bloom-calendar)

**Status: partially working.** Bloom quality changes NAV and cash, but no published fixed-seed season shows a bloom-aligned apiary winning.

## Design intent

Prompt §3.7 asks whether a fixed-seed 365-day year rewards aligning hives to bloom windows and punishes mowing blooming nectar.

## What works / is consequential

- Honey grade carries a signed NAV adjustment: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown:343-360` (`honeyGradeCents`), so careful bloom-aligned grading improves terminal NAV.
- Honey lots settle to cash with grade multipliers (`registry-apiary-harvest.ts:234,317-329`; `registry-livestock-sales.ts:704-710`).
- Pollination fees can add cash where an active contract overlaps flowering (`src/farmbench/engine/bees.ts:1288-1407`).

## What is broken / missing

- `docs/reference/scripted-year-baseline.json` seed 1 remains unprofitable (−470,673 cents) with no apiary driver; no `mechanicScenarios` entry covers bloom alignment or mow blackout.
- The environmental NAV counterfactual covers only `honey_grade` (`runner/lifecycle-drivers-environmental.ts:11,66-80`), not bloom-window alignment or mowing.

## How to fix

Add a bloom-calendar driver and paired counterfactual (aligned hives + no mow vs. mown bloom field) to `lifecycle-drivers-environmental.ts` and publish its fixed-seed NAV/profit in the reference baseline.
