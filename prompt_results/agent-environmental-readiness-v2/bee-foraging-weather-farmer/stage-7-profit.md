# Stage 7 — Profit (bee-foraging-weather)

**Status: partially working.** Each mechanic is consequential in state and NAV, but no fixed-seed apiary year demonstrates that weather-aware placement/harvest wins.

## Design intent

Prompt §3.7 asks whether a fixed-seed 365-day year rewards timing around flyable weather. `lat.md/agent-readiness.md` requires a fixed-seed dispatcher run and a published counterfactual.

## What works / is consequential

- Honey grade, neighbour standing and other environmental quality now carry signed NAV adjustments: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown:330-362` sums `standingCents` (`:330-341`) and `honeyGradeCents` (`:343-349`); `environmentalQualityCents` feeds book NAV (`:365-368`).
- Pollination fees and honey sales post real cash (`bees.ts:1389-1407`; `registry-livestock-sales.ts` settlement path), so weather-driven forage reductions do reach cash.
- A careful-vs-neglect environmental driver exists (`src/farmbench/runner/lifecycle-drivers-environmental.ts:11, 66-80`), but its apiary lens only flips `honey_grade` to A vs processing; it does not vary forage weather.

## What is broken / missing

- The published reference year has no beekeeping at all: `docs/reference/scripted-year-baseline.json` records seeds 1/2/3 with one harvested *crop* lot and profits −470,673 / +883,993 / +1,511,275 cents; seed 1 is still unprofitable and no apiary `mechanicScenarios` entry exists.
- Consequently a honey-only agent cannot demonstrate a weather-timed profitable season from the shipped artifacts; profitability of the mechanic is asserted by unit tests (`tests/unit/engine/apiary-calibrated-forage.test.ts`, `bees-w7-environmental.test.ts`) rather than a published season.

## How to fix

Add a bee-foraging-weather driver that establishes hives, places them on blooming fields, harvests after high-index windows, and publishes seed-1/2/3 NAV plus a no-weather-aware counterfactual in `docs/reference/scripted-year-baseline.json`; verify the published `profitable` flags bidirectionally as for the crop driver.
