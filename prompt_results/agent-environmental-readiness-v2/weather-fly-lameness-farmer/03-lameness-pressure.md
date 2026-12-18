# Stage 3 - Lameness pressure

Static re-audit; no runtime probe was run.

## What works (source-verified)

- `lamenessScoreForHerd(herd, clockOrdinal, {wet, densityRatio})` combines a
  stale hoof-check/footbath stamp (`FOOTBATH_INTERVAL_DAYS` = 21), wet weather
  (`precipMm > 3`), stocking density above the housing cap and poor health or
  disease into a 0..3 score; at `LAMENESS_CULL_SCORE` (2) the herd takes
  `LAMENESS_HEALTH_PENALTY` (0.25/day) and a notice naming a paid footbath
  (`src/farmbench/engine/livestock-husbandry.ts`, lines 2093-2128 and 537-553).
- The programme leg charges `+0.25` health/day in wet weather once the last
  footbath is older than 21 days (`programmePenalties`, lines 893-907).
- Paid footbath actions reset the stamp: `dip_footbath` (1,000 cents,
  `src/farmbench/tools/registry/animal-care.ts`, lines 1869-1917) and
  `manage_livestock action=footbath` (1,000 cents,
  `registry-livestock-parasites.ts`, lines 191-249).
- `checkBarnHygiene` is a priced mutation that restores bedding and re-rolls
  pests (`predation.ts`, lines 781-817).

## Gaps for an agent

- **The lameness leg is unreachable once any programme exists.** It is gated
  `if (programme === undefined && ruminantSpecies(...))` (line 540). A
  footbath-only programme turns the per-herd lameness score off; because
  `programmeActive` is false it also turns off the fly/no-FEC/lice legs
  (High; H1). The footbath-rotation leg survives.
- **Wet weather alone cannot reach the cull threshold.** A healthy, uncrowded
  herd scores only `1` (stale footbath + wet), below `LAMENESS_CULL_SCORE` = 2;
  it needs crowding or low health/disease for the second point. And in a wet
  non-fly month a herd with no management seam returns before the lameness leg
  (`livestock-husbandry.ts`, lines 248-270). So "wet months drive lameness" is
  mostly cosmetic at the healthy baseline (Medium; M6).
- **A footbath can increase wet-weather cost.** Before any treatment a healthy
  herd pays 0; after a footbath the programme leg charges `+0.25/day` in wet
  weather from day 22, and the per-herd score is gone (Medium; M6).
- **No lameness readout.** The score is not published by any tool or the
  observation; `cullClassForHerd`'s `lamenessScore` option has no caller
  (`livestock-cohorts.ts`, lines 1511-1513 and 1682-1691; Low; L6).
- **No species or worker-safety gate on footbath chemical handling.**
  `dip_footbath` applies to any herd and both footbath paths skip the
  `wps_handler`/PPE hazard model the safety system already has; `dip_footbath`
  also does not record a rotation chemical (`animal-care.ts`, lines 1869-1917;
  Low; L9).
- The `3 mm` wet threshold is an unnamed literal in three places (lines 408,
  430, 543) and is not published (Low; L2).

## Verdict

**Functional only for herds with no parasite programme**, and even then the
wet-weather penalty needs crowding or sickness. The paid footbath is the one
reliable lever, and it is also the switch that disables the fly hazard.
