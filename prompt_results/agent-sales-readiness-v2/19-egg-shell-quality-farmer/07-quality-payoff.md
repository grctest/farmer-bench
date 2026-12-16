# Stage 7 — Quality payoff

**Question:** under `--seed 1`, compare broken and intact shells; the revenue gap
must be real.

## What the source shows

- Intact flock: `shellQualityPct` near 96 → flock multiplier ≈0.96; stored `US No. 1`/grade A lots → lot multiplier 1; contamination 0 → final ≈0.96.
- Broken shells / grade B or C stored lots: lot multiplier 0.6 or 0.5, and flock shell quality below 100 scales down; contamination floors further; the floor is 0.25.
- The multiplier applies to `baseRevenueCents` for eggs, so the gap is a direct percentage of the cash posted.
- Free-range housing adds 1.12; confinement 1.0.
- Debate: because the function takes the minimum across all egg lots, the "broken" case can dock a sale of intact eggs if a broken lot merely exists. That is F1.
- No committed `--seed 1` artifact compares the cases; no targeted probe was run here.

## Verdict

**Works directionally, flawed in scope (F1).** The gap is real, but it is not scoped to the lot being sold.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`,
`engine/housing.ts#HOUSING_GUIDE_MATRIX`.
