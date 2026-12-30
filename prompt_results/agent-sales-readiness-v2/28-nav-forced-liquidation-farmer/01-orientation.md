# 01 — Orientation: does `buildObservation` expose NAV, book buckets and rankability?

## Contract (lat.md)

`lat.md/scoring.md` says NAV is the single source of truth, with
`computeNav` as the holding mark and `forcedLiquidationNav` as the bankruptcy
basis, and `scoreFarmRun` always carrying both. `buildObservation`
(`src/farmbench/engine/observe.ts#buildObservation`) is the per-turn projection
the agent sees.

## What the code actually does

- `buildObservation` (`src/farmbench/engine/observe.ts:5509`) projects
  `finance: { cashCents, debtCents, operatingLineCents, navCents }`. The
  `navCents` field is computed at `src/farmbench/engine/observe.ts:6060` as
  `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`.
- `terminalNavCents` (`src/farmbench/engine/state/nav.ts`) calls
  `assessNavAcrossStates(state, state, outcome)` → `scoreFarmRun`, which adds
  the occupancy adjustment and, for `'completed'`, returns the holding basis.
- There is no `navBreakdown`, no per-bucket map, no forced-basis number, no
  haircut-gap number and no rankability field in the observation. Rankability
  is only exposed by the season-manifest read (`get_season_manifest`,
  `src/farmbench/tools/registry/foundation.ts:1143`), which is a season-level
  artifact, not a per-turn decision input.
- `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts:1591`)
  does expose `holding` and `forced` sections with per-bucket values and
  `basisLabels`, but the agent must issue it as a separate tool call.

## Evidence class

`runtime-probed` (seed 1, day 1, morning phase, `get_observation` +
`get_nav_breakdown` + `get_insolvency_status`).

Observed:
- `get_observation` top-level has `navBasis: "holding"` and
  `finance.navCents: 22143014`; it has **no** `nav`/`navComponents` and **no**
  `rankable`/`rankability` key.
- `get_nav_breakdown` returns `holding.totalCents: 22102280` and
  `forced.totalCents: 17357733`, plus `basisLabels`.
- `get_insolvency_status` returns `navCents: 22137700`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- **Finding (MEDIUM):** the observation gives the agent one opaque NAV number.
  Before a sale decision the agent cannot see the book bucket that sale will
  reduce, the forced-liquidation mark, the haircut gap, the bucket basis label,
  or whether its attempt is rankable, without leaving the observation and
  calling two or three more read tools.
- **Fix:** add to `buildObservation` a bounded `nav: { holdingCents,
  forcedCents, basis, components? }` and `rankability: { rankable, outcome }`
  projection sourced from the same single NAV fold used by
  `get_nav_breakdown` (see `findings-and-fixes.md` F4).
