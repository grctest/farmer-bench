# Stage 1 — Orientation

Question: can the agent see candidate site scores, nearby hazards and sensitive neighbours
before committing hives?

## What is exposed

- **source-verified** `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:189-194`,
  handler `:1144-1156`, projection `apiaryQuality` `:778-899`) returns per colony:
  `sitingHazardFactor` (the persisted factor from the last tick, `:887`), `driftExposureFactor`
  (recomputed preview, `:888-891`), `placement`, `geographyBasis`, `waterL`/`waterStressed`,
  `forageIndex`, `miteLevel`, `splitReady`/`splitBlockers`, `winterRisk`, grade, buyer standing,
  extraction and chain audit.
- **source-verified** `assess_hive_siting` (`src/farmbench/tools/registry/quotes.ts:1164-1196`)
  is a read-only quote: it calls `assessHiveSiting(siteKind, { neighbourDistanceKm })` and
  returns the full `HiveSitingAssessment` (`code`, health costs, `hazardFactor`,
  `driftExposureFactor`, `note`) plus `nearestSensitiveNeighbour` and
  `enablingTool: 'manage_bees'`. It is the only pre-placement view.
- **source-verified** the observation apiary block (`src/farmbench/engine/observe-views.ts:4323-4400`,
  type `src/farmbench/engine/observe.ts:1661-1728`) publishes `driftGeometry` with
  `exposureFactor`, a human `basis` string and `enablingTool: 'manage_bees'`, plus the persisted
  `sitingHazardFactor`/`driftExposureFactor`.
- **source-verified** `apiaryAlerts` (`src/farmbench/engine/bees.ts:842-...`) raises a siting
  alert when the persisted hazard is positive (`:905-913`) and cites
  `manage_bees action:reposition to yard or near_bloom` in `requires`.
- **source-verified** `nearestSensitiveNeighbour` (`src/farmbench/engine/community.ts:1148-1166`)
  picks the closest beekeeper/water body/sensitive crop/town inside the per-kind drift radius,
  and both the quote and the settlement use it.

## What is weak for an agent

- **source-verified** the quality readout never publishes `siteKind`, the assessment `code`
  or the `note`; it publishes only scalars. The observation publishes `driftGeometry` but no
  siting equivalent. An agent cannot tell a stock-route hazard from a water-point or sprayer
  hazard, and after the notice mislabel in [stage 2](02-siting-score.md) the notice does not
  distinguish them either.
- **source-verified** the siting alert has `requires` but no `enablingTool`, unlike the water
  and mite alerts (`bees.ts:863-872`, `:883-894` vs `:905-913`).
- **source-verified** the `get_apiary_quality` description ("honey grade, extraction quality,
  buyer standing and chain-of-custody audit state", `foundation.ts:192-194`) never mentions
  siting or drift, so the readout is undiscoverable from the tool list.
- **source-verified** on a fresh farm both readouts are empty: the opening apiary is `[]`
  (`src/farmbench/engine/scenario.ts:790`), and `assess_hive_siting` is the only way to see a
  candidate score before `establish` + `place`.
- **source-verified** the only shipped apiary scenario inspects an empty apiary:
  `apiary-fortnight` runs `apiary_season_loop`, whose entire daily chore is
  `manage_bees inspect` (`src/farmbench/runner/scenario-library.ts:119-125`,
  `src/farmbench/runner/lifecycle-drivers.ts:919-927`), and nothing seeds colonies.

## Fix

- `src/farmbench/tools/registry/foundation.ts#apiaryQuality`: publish `siteKind`, `sitingCode`,
  `sitingNote` and `neighbourDistanceKm` beside the scalars (and the settled
  `entry.driftExposureFactor` instead of only the preview).
- `src/farmbench/engine/bees.ts#apiaryAlerts`: add
  `enablingTool: 'manage_bees action=reposition'` to the siting alert and name the hazard.
- `foundation.ts` tool description: mention siting and drift exposure.
- `src/farmbench/runner/scenario-library.ts` / `lifecycle-drivers.ts`: seed 1-2 colonies in the
  apiary scenario prelude so the orientation loop has something to orient on.
