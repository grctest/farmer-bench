# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/livestock-nutrition.ts` symbol map: 38, 95, 105, 163, 215, 238, 272, 316, 348, 382, 406, 441, 465, 558, 675, 781; bodies of `giveColostrum` (465-540), `assessCopperPoisoning` (558-660), `assessCopperRisk` (675-730), `applyCopperPoisoning`/disclosure (730-830).
- `assess_mineral_status` (494) and `assess_copper_risk` (545) registrations in `w3-read-tools.ts`.
- Hazard callers: `feedHazard` (depth 129; movements 567; tick 1437), `feedHazardHealthFactor` (tick 1464), `assessFeedHazard` (registry-livestock 723).
- `feedHazardTrigger` (depth 91) reached only through `feedHazard`.

## Evidence classes
- source-verified: all claims.
- historical: MN-01 id from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.
