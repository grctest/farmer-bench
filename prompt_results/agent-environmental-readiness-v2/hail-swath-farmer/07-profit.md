# 07 — Profit

Stage 7: does a fixed-seed 365-day year make swath placement consequential so field location changes the bottom line, or is hail cosmetic?

## What the 365-day ledger shows (`runtime-probed`)

- **Seed 1 has no hail in year 0.** The event roll in `events.ts#createEventSystem`
  (`annual_probability 0.20` from `events.json`) produces zero hail ticks over the
  365-day year-0 calendar; the first seed-1 hail is year 2 day 311 (P6). The
  prompt suggests `--seed 1`, so the canonical 365-day season contains no hail
  event to test swath placement at all.
- With only one starting field (`F-001`), even an armed hail day gives the agent
  nothing to compare until it acquires more land.
- **The matching counterfactual lens fails.** `runLensCounterfactual('hail-swath-farmer','1')`
  returned `navDeltaCents: 0`, `pass: false` (P7). The lens is
  `cropLens('hail-swath-farmer', 'growing crops yield', 160, 50, ['unhailed','hailed'])`
  in `src/farmbench/runner/lifecycle-drivers-environmental.ts:856`: a state patch
  of `yieldPotentialPerAcre` (via `cropTransform` → `pairedCropStand`) that is not
  propagated through `cumulativeQuality` at the default 1-day horizon.
- Even a live hail event is nearly cosmetic (P5): a non-lethal hail day moves
  season yield by ~0.01–0.02%. Only a stand kill (binary) has real economic
  weight, and for seeded `medium` hail that requires `swath ≥ 0.857` at
  `emergence`/`vegetative`.
- Hail also cannot produce a differentiated field-location edge because the
  background share puts every field at 0.3 of regional intensity (P4).

## Verdict for the stage

**Not established / largely cosmetic.**

| Question | Answer |
|---|---|
| Does swath placement change the bottom line? | Only if a young stand dies (`HAIL_KILL_THRESHOLD`); non-lethal hail ≈ 0.01–0.02% yield. |
| Is the effect field-location dependent? | The swath is directional, but the 0.3 floor and season averaging flatten it. |
| Does the fixed-seed 365-day season exercise it? | Seed 1 year 0: **no hail event**. |
| Does the matching lens pass? | No — `delta 0`, `pass: false`. |

## Fixes

- Recalibrate the hail yield path so a hit matters (F-02): carry a cumulative hail
  loss instead of a season-averaged daily channel.
- Remove the background floor so unhit fields are spared (F-01).
- Choose a seed with a hail event in the scored year for the audit (e.g. seed 8
  day 341, or seed 4 year 1) or make the annual hail roll fire in year 0 for
  seed 1.
- Fix the `hail-swath-farmer` lens to run an actual year-long counterfactual on
  `hailSwathIntensity`, not a `yieldPotentialPerAcre` state patch at a 1-day
  horizon (F-03).
- Allow high-severity hail outside compound campaigns so the kill gate is
  reachable (F-09).
