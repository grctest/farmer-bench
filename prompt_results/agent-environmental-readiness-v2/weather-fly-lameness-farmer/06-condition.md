# Stage 6 - Condition

Body-condition drift under unmanaged fly and lameness pressure.

## What works

- `livestock-depth.ts#bodyConditionScore` maps live/target weight ratios
  (0.9/0.8/0.7/0.6 to scores 5..1), and `bcsTrend` fits a least-squares slope
  with a +/-0.05 dead band (`livestock-depth.ts:44+`).
- `livestock-reserves.ts#conditionDrift` (`138-190`) is the daily drift: it
  starts at +0.02 and subtracts up to 0.35 for a water shortfall, 0.25 for feed,
  0.2 for disease, plus thermal and mineral terms, and returns named reasons.
- The tick persists `conditionScore`, `tickConditionOffset` and a 14-entry BCS
  history (`nextBcsHistory`, `lat.md/nutrient-herd-detail.md#Body condition and hazards`).
- The BCS trend is published by `get_welfare_report` and `get_herd_status`
  (`animal-care.ts:881`, `foundation.ts:470`).

## What is broken or missing

1. **Fly and lameness pressure do not enter condition drift directly.**
   `conditionDrift` takes feed, water, health, thermal, disease and deficiency
   inputs (`livestock-reserves.ts:138-153`) but no fly-strike or lameness
   term; their effect on condition is only indirect through `healthPct`.
   An agent cannot attribute a condition slide to the husbandry it is trying to
   manage.
2. **The managed/unmanaged divergence is confounded.** Because a
   footbath-only programme removes the fly penalty (stage 2), a herd that
   buys one cheap footbath keeps a higher condition than an unmanaged herd
   without actually being fly-protected - the divergence the lens wants to
   measure is inverted.
3. **The trend needs history.** `bcsTrend` returns `steady` with zero slope
   under two entries and only tracked herds append history, so a herd without
   a tracking action shows no trend at all.

## Fixes

- Add fly-strike and lameness severities as explicit `conditionDrift` inputs
  (or as named reasons) so the loss is attributable.
- Fix the programme hazard gating (stage 2) before reading condition as a
  management signal.
- Enable the BCS history by default for herds with a water/feed record, or
  publish `insufficient-history` instead of `steady`.
