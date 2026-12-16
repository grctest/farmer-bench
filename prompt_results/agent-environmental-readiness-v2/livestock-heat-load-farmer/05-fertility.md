# Stage 5 - Fertility

## What works (source-verified)

- tMax reaches conception on all live paths: `conceptionProbability` applies
  `heatFertilityFactor` (AI and natural service are both passed the day's
  `tMaxC` in `registry-livestock-husbandry.ts`), and timed AI passes
  `aiWx.tMaxC` into `syncProtocolConception`
  (`src/farmbench/engine/advanced-reproduction.ts` line 283).
- Pregnancy loss reads THI: `gestationLossProbability(herd, tMaxC, rhPct)` adds
  `thiConceptionPenalty(tMaxC, rhPct)` (livestock-breeding.ts lines 350-386),
  and `advanceHerdGestation` is the live Night authority.
- Heat detection quality also prices conception.

## Gaps for an agent

- **Two heat-fertility authorities disagree.** Conception uses a linear tMax
  curve to a floor (`heatFertilityFactor`, livestock-ration), while gestation
  loss uses a THI-above-threshold penalty (`thiConceptionPenalty`,
  livestock-breeding). Same animal, same day, two incompatible heat models
  (Medium).
- `heatFertilityFactor` has no engine caller outside the public barrels; it is
  used only through `conceptionProbability` (source-verified by grep), so the
  doc's claim that it is an authority is only half true.

## Verdict

**Functional**: ambient heat really reduces conception and raises pregnancy loss.
