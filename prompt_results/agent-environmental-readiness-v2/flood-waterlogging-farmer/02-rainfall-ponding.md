# Stage 2 - Rainfall ponding

## What works (source-verified)

- `src/farmbench/engine/soil.ts#updateSoilWithFlux` derives `runoffMm` from
  precipitation above infiltration capacity, `pondedMm` through
  `pondingMmFromRunoff` net of drainage, and applies tile drainage with a floor
  at 60% of available water, so prolonged rain really ponds and raises WFPS.
- Agronomy blocks work while a flood event is active: `floodActive` from
  `isEventActive(state.events, 'flood', ticks)` gates `trafficable` in
  `src/farmbench/engine/agronomy.ts` (line ~1447-1470), and the scheduler refuses
  orders on non-trafficable fields.
- Waterlogging stress is priced in yield (`waterloggingStressFactor`,
  `WATERLOGGING_ONSET_WFPS` / `WATERLOGGING_FULL_WFPS` in
  `src/farmbench/engine/yield.ts`).

## Gaps for an agent

- **Instant drown kill.** `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  kills a young stand (`emergence`/`vegetative`) on the *first* tick with
  WFPS >= 0.75, pond depth >= 10 mm, or any active flood event
  (`DROWN_WFPS = 0.75`, `DROWN_POND_MM = 10`). There is no exposure duration or
  accumulation, so 10 mm of standing water for one phase is fatal while real
  seedlings survive short ponding (Medium).
- Pond depth is an instantaneous estimate from runoff/infiltration, not a
  persisted hydrograph, so "how long was the field ponded" is not reconstructable
  for a post-mortem (Low).

## Verdict

**Exposed, reachable and functional**, with a severity question on the drown
threshold.
