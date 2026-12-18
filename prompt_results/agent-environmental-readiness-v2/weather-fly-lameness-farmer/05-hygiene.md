# Stage 5 - Hygiene

Static re-audit; no runtime probe was run.

## What works (source-verified)

- `checkBarnHygiene(state, herdId, clock, seed)` charges
  `BARN_HYGIENE_COST_CENTS` (1,200 cents) plus zero-cost bedding/clean care,
  records both care tasks, and writes bedding `95`, a seeded `pestCount`
  (`floor(draw * 6)`, 0..5) and `lastHygieneDay` (`predation.ts`, lines 781-817).
  It refuses without cash or without a registered predation seam.
- Night drift is real: bedding decays `1.5`/night (floor 40) and pests creep up
  on 30% of nights to a cap of 8 (`predation.ts`, lines 891-908).
- Bedding condition reaches dairy mastitis risk
  (`livestock-tick.ts`, lines 1078-1080), ammonia (`ammoniaPpmForHerd`), pen
  gain factors and welfare care/bedding components - so the paid round has
  provable downstream effects.
- Pest pressure now reaches disease introduction:
  `predationIntroductionMultiplier` adds `pests * 0.01`
  (`predation.ts`, lines 1053-1073), called from `livestock-tick.ts` line 1155.
- Hygiene alerts exist (bedding < 60, pests >= 5, hygiene overdue > 14 days)
  and are fanned into the observation (`predation.ts`, lines 1102-1137;
  `observe-views.ts` line 5066).

## Gaps for an agent

- **Hygiene still does not feed fly-strike or lameness.** The fly band reads
  only season/window/freshness, and the lameness score reads only footbath age,
  wet, density and health - never `pestCount`, `lastHygieneDay` or bedding
  (Medium; M1, partially resolved: the disease term now exists, the lens
  hazards do not).
- **The hygiene-overdue alert ignores the year index.**
  `state.clock.day - current.lastHygieneDay - 14` compares two day-of-year
  values without `yearIndex`, so it under-reports across a year boundary
  (`predation.ts`, lines 1126-1127; Low; L4).
- **A paid round can worsen the pest state.** `pestCount` is re-rolled 0..5
  from the seed, so a herd at 2 pests can leave the paid round at 5
  (`predation.ts`, lines 806-813). Bedding is always restored, pests are not.
- The 14-day hygiene interval and the 30%-per-night pest drift are unpublished
  magic numbers (Low; L2).

## Verdict

**Functional for bedding and disease pressure, partial for this lens.** The
hygiene action mutates real state and now matters to disease introduction, but
it remains disconnected from fly-strike and lameness - the two hazards the
weather-fly-lameness farmer is supposed to manage.
