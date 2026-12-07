# Verification - guardian dogs

## Fixed evidence setup
seed `42`, ruleset `standard`, opening scenario "standard diversified farm", horizon `365` days
(730 for multi-year reasoning), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`.

## What was verified (source-verified)
- Catalog identity and working-dog cap: `ANIMAL_IDS` includes `guardian_dog` (catalog/schemas.ts:331);
  `WORKING_DOG_CAP = 4` (livestock-constants.ts:16); `HERD_HOUSING_CAPS.guardian_dog` and
  `HERD_CAPACITY_CAPS.guardian_dog` both bind the cap (livestock-constants.ts:64;
  registry-livestock-sales.ts:1508).
- Buy path persists `workingAnimal` and `yardSiting` (registry-livestock-sales.ts:2073-2088).
- Chore registry and yard-repair/water behaviour (species-husbandry.ts:177-241, 453-518).
- Freshness/health/yard deterrence math and 0.55 ceiling (species-husbandry.ts:57-74, 590-634).
- Assignment validation and bounds (predation.ts:121, 272-345).
- Night kill/injury, stamp clearing, carcass attractant, disease multiplier (predation.ts:184-193,
  368-434, 666-846).
- Daily-mortality walk-stamp clearing (livestock-tick.ts:1781-1788).
- Predation-state invariant (invariants-livestock.ts:181-247).
- Liability helpers and readout (wellbeing-system.ts:200-302, 425-450); liability poster
  (species-husbandry.ts:1405-1456).
- Sale gate dead-stock refusal and no dog cull product (livestock-sale-gate.ts:67-81, 602-619;
  animal-enterprises.ts:148-156).

## What could not be verified
- Exact nightly kill/ injury frequencies and 365/730-day herd outcomes (would need a dispatcher probe;
  **not re-probed**).
- Whether a housing structure is always available at purchase (inventory-dependent); the range trap is
  proven conditional on buying range with no structure.
- Neighbour/premises spread: absent by inspection.

## Queries / commands used
- grep in `src/farmbench` for `guardian_dog|guardianWalkReduction|withoutGuardianWalkStamp|
  walk_guardian_dogs|yardSiting|guardianDogBite|postGuardianDogLiability|assignGuardian|
  assignedGuardianReduction|guardianHerdIds`.
- grep `settleMortality|withoutGuardianWalkStamp|guardianWalk|predation` scoped to `livestock-tick*.ts`.
- read of the files cited in each gate document.
- **No bash, no tests, no lint/typecheck, no `lat check`, no provider, no dispatcher probe** were run.

## Evidence-class summary
- source-verified: all findings and gate claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: prior prompt text only, not used as proof.

## Replay / year-boundary assertions
- Walk freshness uses absolute ordinals and does not reset at day 365 (species-husbandry.ts:595-601).
- Liability posting is guarded by a day-unique notice id and posts once (species-husbandry.ts:1417-1419).
- A replacement dog is a fresh herd record and inherits no walk stamp (registry-livestock-sales.ts:2056-2120).
