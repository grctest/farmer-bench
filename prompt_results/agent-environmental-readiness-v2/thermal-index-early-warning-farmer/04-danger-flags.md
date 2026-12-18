# Stage 4 - Danger flags

## What works (source-verified)

- `stressIsDangerous(index, kind)` is the single cold predicate, consumed by
  the tick, the observation and `get_herd_status`
  (`src/farmbench/engine/livestock-tick.ts:237`,
  `src/farmbench/engine/observe-views.ts:4171`,
  `src/farmbench/tools/registry/foundation.ts:607`).
- The breeding path consumes a THI margin at service
  (`conceptionProbability`, `src/farmbench/engine/livestock-ration.ts:532-565`)
  and a THI penalty at calving (`thiConceptionPenalty`,
  `src/farmbench/engine/livestock-breeding.ts:291-295, 346-350`).
- The observation and foundation read project both booleans per herd, and the
  observation now also publishes the heat threshold
  (`observe-views.ts:4167-4174`).

## Gaps for an agent

- **The heat flag has three disagreeing authorities** (H1). `heatDanger` is
  equivalent to `tMaxC >= 32`; `stressIsDangerous(...,'heat')` (THI-80) is
  uncalled; the fertility curve starts at THI ~74. An agent cannot tell which
  band the boolean represents, and at 90% RH the published `thermalThreshold`
  (88) contradicts the conventional 80.
- **Flags are boolean and instantaneous.** No "danger in N hours/days"
  projection from the forecast; forward heat windows cover only layer, feedlot
  and broiler, and cold has none (Medium, M1).
- **No enabling tool on the flags.** The flags carry no adjacent tool or
  severity; only separate heat-window alerts have enabling tools (Medium, M2).
- **No species threshold.** Heat and cold share one band across species (Low,
  L2).

## Fix

Resolve one heat rule, add a 1-3 day forecast margin with the run seed, attach
`manage_livestock`/`manage_water_ops` to a flag-derived alert, and publish
species thresholds.

## Verdict

**Reachable but inconsistent.**
