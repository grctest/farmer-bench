# Stage 2 - Rainfall ponding

Does prolonged rain actually pond fields and block work orders? **Ponding is
computed and can block, but the rain path is weaker than the flood-event path,
and ponding is not carried forward.**

## What works (source-verified)

- `src/farmbench/engine/soil.ts#updateSoilWithFlux` caps infiltration at
  `infiltrationCapacityMm(texture, organic matter) * hours`, derives runoff from
  the excess, computes `pondedMm` through `pondingMmFromRunoff` net of drainage,
  and folds ponded water into `preDrainWaterFilledPoreSpace`. Prolonged rain
  really raises soil water and, in heavy events, ponds.
- Agronomy blocks work while a flood event is active: `floodActive` from
  `isEventActive(state.events, 'flood', ticks)` gates `trafficable`
  (`src/farmbench/engine/agronomy.ts` lines ~1447-1472), and the scheduler
  pauses or refuses orders on non-trafficable fields
  (`src/farmbench/engine/scheduler/index.ts` lines ~964-1001, ~1249, ~1811,
  ~1889). `trafficOverride` is a deliberate, priced bypass of the wetness
  block (mud wear/fuel, `machinery.ts` lines ~155-222), not a free pass.
- Waterlogging stress is priced in yield through
  `drainedWaterloggingFactor` / `WATERLOGGING_ONSET_WFPS` /
  `WATERLOGGING_FULL_WFPS` (`agronomy.ts` lines ~1814-1828).

## Gaps for an agent

- **The flood that blocks everything is not caused by rain.** Floods roll from
  the seeded event draw with no precipitation or ponding condition
  (`events.ts` lines ~790-814), can fire on dry ground, and their magnitude
  band is display-only (finding N2). Conversely, heavy rain alone does not
  trigger a flood.
- **Wet-driven blocking is documented as rare.** `lat.md/weather.md` line 80
  states that in the shipped seed profiles non-trafficable days are
  freeze-driven because the wet threshold is rarely reached. If true, rain
  ponding mostly affects yield/denitrification rather than blocking work;
  the flood event flag is the dominant block.
- **Ponded water does not carry over.** No production caller passes
  `pondedWaterMm` back into `updateSoilWithFlux`, so each tick starts from a
  dry surface even though the previous tick left ponding (finding N7).
- **Trafficability ignores pond depth.** A field with standing water can stay
  workable while the kill gate counts the same water as a drowning risk
  (finding L1).
- **Instant drown kill.** `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  kills a young stand on the first tick with WFPS >= 0.75, pond depth >= 10 mm,
  or any active flood (`DROWN_WFPS`/`DROWN_POND_MM`, lines ~208-219). There is
  no exposure duration or graded loss, and `DROWN_WFPS` equals the
  trafficability ceiling (finding M3).

## Verdict

**Exposed, reachable and functional**, with calibration gaps: ponding reaches
WFPS and the kill gate in the same tick, but it is not a persisted hydrograph,
the wet block is documented as rare, and the flood event that dominates
blocking is weather-independent.
