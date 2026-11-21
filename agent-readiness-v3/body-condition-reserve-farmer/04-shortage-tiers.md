# Stage 4: Shortage tiers - allocation, freeze, condition drift

## Intended behavior

Turn dwindling reserves into graded shortage outcomes: sequential per-head allocation,
hunger/thirst tiers, freeze fractions on water, and condition drift before animals die.
The design names `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`,
`waterFreezeFraction`, and `conditionDrift`
(`lat.md/nutrient-herd-detail.md#Reserves and mortality`;
`lat.md/livestock-systems.md#Nutrition and growth`, which notes the frozen-share and
shortfall outcome; `lat.md/livestock.md#Detail levels` for cohort/individual resolution).

## What works now (seed 1)

- Sequential allocation and tiers are fully implemented: `allocateSequentialShares`
  (`livestock-reserves.ts:424-443`) fills id-sorted heads by `min(need, remaining)`;
  `hungerTierForShare`/`thirstTierForShare` (lines 331-348) classify `ok`/`hungry`/
  `starving` and `ok`/`thirsty`/`parched`; `tierHeadsNutrition` and
  `rollupCohortsHungerThirst` (lines 446-595) roll to cohort flags. They are consumed by
  `src/farmbench/engine/livestock-cohorts.ts:1313`, so the mechanics are live in
  cohort/individual detail and the timing guarantee (usable < totalNeed iff a tail head
  has share < 1) is documented at lines 415-423.
- Freeze is live in the tick: `waterAvailability = (1 - waterFreezeFraction(tMinC,
  heated)) * qualityScore` (`livestock-tick.ts:689-691`), plus paddock/water-operation
  uses (`grazing.ts:356,382,445`, `water-operations.ts:251`).
- Condition drift is live through `updateLivestock`: feed/water shortfall, thermal,
  disease and low-health terms erode score/health (`livestock.ts:250-260` calling
  `conditionDrift`, livestock-reserves.ts:124-170). Probe neglect: score fell
  5 -> 2.34 (day 4) -> 1 (day 7), with `bcsTrend` falling -0.532; feed/water top-ups
  stopped the fall.
- Herd-level (default) shortage is a real sufficiency ratio: `updateLivestock` computes
  `feedSufficiency`/`waterSufficiency` from usable reserve vs need
  (`livestock.ts:215-223`) and a care ledger stamps feed/water due work.

## What is broken or missing now

- **F-04 (Low): tier granularity is gated behind `realism_v1`.** The scenario runs the
  default `standard` ruleset, which uses herd detail (README.md rulesets;
  `src/farmbench/engine/run-config.ts#resolveLivestockDetail`). `allocateSequentialShares`
  and the hunger/thirst tier helpers only execute via `livestock-cohorts.ts`, so in the
  watcher's actual run there is no observable per-head tier, no worst-tier flag, and no
  affected-head count - shortage collapses to a single herd sufficiency number. The
  stage-4 contract is therefore only partially present in the played configuration.
- Herd-level shortage also lacks an early *graded* warning in the observation: care
  reasons `["feed","water"]` only appeared after a chore had been logged; a never-fed
  dying herd showed `neglected:false` through day 7 (F-05).
- Drift/score divergence noted in 02-scoring.md: the persisted drifted score is
  overwritten by the weight/health-derived score each tick, so tier-driven condition
  erosion feeds back mainly through health for non-growth species.

## Exact fixes

1. Derive a minimal tier view for herd-detail runs in `get_herd_status`: from
   `feedSufficiency`/`waterSufficiency` report `worstHunger = hungerTierForShare(feedShare)`,
   `worstThirst = thirstTierForShare(waterShare)`, and `affectedHeads` approximated by the
   shortfall share x head. This makes the tier contract observable without forcing
   `realism_v1`.
2. Alternatively document in `lat.md/livestock.md#Detail levels` and the status tool
   description that per-head tiers require `--ruleset realism_v1 --livestock-detail
   cohort|individual`, and add a default-run `care`/observation alert for feed/water share
   < 1 (F-05) so the watcher is not blind in standard runs.
3. Keep the sequential-fill timing guarantee tested (already documented at
   livestock-reserves.ts:415-423) when changing any caller.
