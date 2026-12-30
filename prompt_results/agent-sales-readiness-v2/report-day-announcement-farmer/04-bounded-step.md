# 4. Bounded step

**Question:** does `reportStepBps` produce a seeded step within the published band on each report day?

## Verdict

**Works.** `reportStepBps` (`src/farmbench/engine/market-rhythm.ts:85-102`) draws from the isolated `markets.report` stream at coordinate `report:<id>` and returns `round((draw - 0.5) * 2 * band)`, so the result is deterministic, symmetric around zero and bounded by `±band`. An unknown report id with no explicit band throws `RangeError` rather than drawing an arbitrary magnitude. The tool surface never forwards a caller band, so an agent cannot widen the step.

## Fixed-seed probe (`--seed 1`)

`probe-report-calendar-365.ts` reported:

| report | day | bandBps | seed-1 step | withinBand |
|---|---|---|---|---|
| planting_intentions | 90 | 90 | −30 | yes |
| crop_progress | 190 | 120 | −34 | yes |
| livestock_on_feed | 210 | 140 | −83 | yes |
| supply_demand | 250 | 180 | −91 | yes |

The applied change matched the seeded step on every live crop (for example day 90 corn 460 → 459 and day 190 corn 459 → 457 in the isolated finance loop), and the 210 livestock report left corn unchanged while moving cattle/hog (its only target crops). `probe-dispatcher-report-sale.ts` showed the same step through the real tick: day-90 corn 470 → 469 with `appliedReportBps["planting_intentions@0"] = -30`.

For a favorable direction `--seed 4` gives `+20`, `+48`, `-13`, `-51`; the day-90 +20 bps moved the day-90 close 464 → 465.

## Caveats

- **Seed 1 is all-bearish (4/4).** This is a valid seeded draw, not an out-of-band step, but it means the report-day-announcement persona's "sell after a favorable announcement" branch has no trigger in the canonical seed (finding F3).
- The step is rounded to whole cents against the current price, so on a 460c quote a ±20–30 bps step is a 1c move (470 → 469). The notice reports bps, not cents.
- Repeat application is guarded by the `appliedReports` marker; a direct helper replay on the same night returned identical prices in the probe.

## Evidence class

`runtime-probed` (seed 1 schedule/step probe, seed 4 direction probe, dispatcher report night) + `source-verified` (`reportStepBps` and `advanceMarketRhythmNight`).
