# Stage 2: Scoring - body condition and direction trends

## Intended behavior

Score body condition per herd and report its direction. The design names
`bodyConditionScore` and `bcsTrend` as the scoring/trend primitives
(`lat.md/nutrient-herd-detail.md#Body condition and hazards`), with a bounded history
buffer the Night tick appends to (`src/farmbench/engine/livestock-depth.ts#nextBcsHistory`).
`lat.md/livestock-systems.md#Nutrition and growth` ties reserves to condition through
`conditionDrift`. The watcher must be able to start tracking, read a score, and read a
trend before the mortality line is crossed.

## What works now (seed 1)

- `track_condition` is exposed (`src/farmbench/tools/registry/animal-care.ts#track_condition`,
  order 91.5, phase M/A/E, available when a herd exists). `mode:"start"` seeds
  `herd.conditionScoreHistory` from the current score (or `[]` when none is set) and
  returns `{tracking:true, history, trend:bcsTrend(seeded)}`. `mode:"stop"` clears it.
  Probe start returned OK.
- The Night tick appends to the seeded buffer at night only (`livestock-tick.ts:945-954`,
  via `nextBcsHistory`), capped at 14 entries (`livestock-depth.ts:137-150`). After the
  neglect probe, the persisted history was `[4.5,3.7,3,2.3,1.6,1,1,1]`.
- `bcsTrend` is a real least-squares slope with a +-0.05 dead band
  (`livestock-depth.ts:35-68`). `get_welfare_report` exposes it for tracked herds
  (`animal-care.ts#get_welfare_report`, line 509-511). Probe after 14 neglect days:
  `bcsTrend:{direction:"falling", slopePerEntry:-0.532, entries:8}`; the watched herd
  after top-ups read `direction:"steady", slopePerEntry:0.05, entries:3`. So direction
  genuinely reflects trajectory and is reachable through the public surface.
- `bodyConditionScore` is live in the tick for growth species
  (`livestock-tick.ts:692-698`); for layers (no growth curve) the tick derives score from
  health via `conditionScoreFromHealth` (livestock-reserves.ts:112-117), which is then
  drifted by `conditionDrift` inside `updateLivestock` (`livestock.ts:250-260`).

## What is broken or missing now

- **The score the trend records is not the score the drift writes.** `nextBcsHistory`
  receives the pre-drift `conditionScore` computed at `livestock-tick.ts:692-698`, while
  the persisted `herd.conditionScore` is the post-drift value from `updateLivestock`
  (`livestock-tick.ts:868`, `livestock.ts:279`). Next tick the pre-drift score is
  recomputed from weight (growth species) or health (others) and overwrites the drifted
  value (`livestock-tick.ts:692`), so per-day drift does not accumulate in the score.
  For layers the drift only feeds back indirectly through `healthDelta` -> health. The
  trend therefore tracks weight/health, not the reserve-driven conditionDrift the design
  describes. This is subtle but means "condition rebound after top-up" can lag or be
  muted for growth species.
- **Trend is only on `get_welfare_report`, not on `get_herd_status` or `buildObservation`**
  (see F-02/F-05). An agent that orients with `get_herd_status` sees a single
  `conditionScore` with no direction until it calls a differently-named welfare tool.
- No functional defect in `bcsTrend` itself; it is correct and settled (read-only).

## Exact fixes

1. Make the history record the settled score: pass `updated.conditionScore` (post-drift,
   `livestock-tick.ts:868`) to `nextBcsHistory` instead of the pre-drift `conditionScore`
   variable, OR persist the pre-drift score as the canonical `conditionScore` so the two
   agree. Add a test that a multi-day feed shortfall produces a falling trend and that a
   top-up reverses it for a growth species.
2. Surface `bcsTrend` on `get_herd_status` and add a `condition falling` alert in
   `buildObservation` (F-02/F-05) so scoring answers reach the agent without tool-hunting.
3. Document in `lat.md/nutrient-herd-detail.md#Body condition and hazards` which score
   (weight-derived vs health-derived vs drifted) is canonical for each detail level.
