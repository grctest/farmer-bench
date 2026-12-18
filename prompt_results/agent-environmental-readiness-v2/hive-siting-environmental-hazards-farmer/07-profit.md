# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward careful, hazard-aware siting and punish lethal
sites, or are siting scores cosmetic?

## What works

- **source-verified** the hazard is priced into live paths (nectar, forage, hive book value,
  herd health, grade via health), so a bad site is not purely cosmetic: over 365 days the
  forage and value multipliers compound into honey kg, grade and colony survival.
- **committed-artifact** `docs/reference/scripted-year-baseline.json` publishes 120 lens
  counterfactuals on seed 3, and `scripts/check-reference-year.ts` recomputes them. The
  hive-siting entry (`deltaCents: 75000`) is a one-day honey-lot proxy.

## What is broken or missing

- **source-verified** no published lens prices siting over a horizon: the only
  hive-siting lens is `lotLens('hive-siting-environmental-hazards-farmer', ...)`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:975-982`), which patches a honey
  lot from 100,000 to 25,000 cents and runs for the default one day
  (`src/farmbench/runner/scenario-library.ts:902`: `horizonDays = days ?? spec.horizonDays ?? 1`).
  It never reads `apiarySeams.siteKind` and never runs the apiary system. There is no apiary
  spec in either multi-day lens list: `PAIRED_ENVIRONMENTAL_LENSES`
  (`lifecycle-drivers-environmental.ts:1827-1860`, 365 days via `pairedLens` `:459-479`) or
  `COLD_START_LENSES` (`COLD_START_DRIVER_HORIZON_DAYS = 365`, `:1947`, `:2007-2076`).
- **committed-artifact** the proxy is indistinguishable from an unrelated lens: the committed
  baseline gives `hive-siting-environmental-hazards-farmer` and
  `beekeeper-coordination-bloom-spray-farmer` identical `carefulHash`, `controlHash` and
  `deltaCents` (75,000). The "profit" evidence cannot be attributed to siting.
- **source-verified** the apiary enterprise cannot be exercised by the shipped driver:
  `apiary-fortnight` runs `apiary_season_loop`, whose only chore is `manage_bees inspect`
  (`src/farmbench/runner/lifecycle-drivers.ts:919-927`), and the opening farm has no
  colonies (`src/farmbench/engine/scenario.ts:790`), so the 14-day probe inspects nothing.
- **source-verified** an apiary profit test must first establish colonies (25,000 cents
  each, `apiary.json:10`) and wait for the day-60..240 nectar season
  (`apiary.json:14-15`); a one-day lens measures nothing.

## Fix

- `src/farmbench/runner/lifecycle-drivers-environmental.ts`: add a paired siting lens with
  arms `hive_site_yard` vs `hive_site_stock_route` that seeds one colony and transforms
  `apiarySeams[].siteKind`, registered in `PAIRED_ENVIRONMENTAL_LENSES` (365-day horizon).
  Publish the apiary NAV delta (honey grade bucket + colony value) so the counterfactual is
  attributable to siting rather than general stewardship.
- Seed 1–2 colonies in the `apiary-fortnight` scenario prelude so the apiary driver actually
  exercises the apiary.
