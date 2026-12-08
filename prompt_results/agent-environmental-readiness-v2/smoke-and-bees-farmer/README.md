# Smoke-and-bees farmer - environmental readiness audit

Audit of FarmBench smoke and wildfire effects for a honey-focused apiary: do smoke days restrict
forage and taint honey, and do work-window flags reach apiary health, honey grade or pollination?

## Fixed evidence setup

- Seed `42`, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed** (no provider, dispatcher probe, tests, check chain or lat CLI).

## Overall verdict

**Partially functional.** The smoke-to-bee chain is live: the work-window smoke index and the
`wildfire_smoke` event reach the apiary tick, `smokeForageFactor` reduces forage, smoke raises
persisted honey taint, and taint lowers the honey grade and price multiplier. Clean storage is a
paid mitigation. The gaps are that apiary direct actions are not gated by the smoke work window
(only field work orders are), and the `get_apiary_quality` forage readout omits smoke while the
observation includes it.

**Original verdict -> enhanced verdict: Partially functional -> Partially functional.** The
enhancement pass re-confirmed all five findings, corrected none, invalidated none, and added one
new Medium: smoke taint and its health debit accrue per phase tick (4x per day) because the apiary
tick runs all four phases. Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new.

**Technical result:** smoke affects bees, honey grade and forage; apiary labor is not restricted.
**Economic result:** not re-probed; no fixed-seed profitability claim is made.

## Stages

1. [Orientation](stage-1-orientation.md)
2. [Work-window assessment](stage-2-work-window.md)
3. [Forage restriction](stage-3-forage.md)
4. [Honey taint](stage-4-honey-taint.md)
5. [Wildfire events](stage-5-wildfire.md)
6. [Grain-only smoke damage](stage-6-grain-only.md)
7. [Profit](stage-7-profit.md)

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs read

`lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/livestock.md` and the other non-test
`lat.md` pages, plus the root `README.md`.
