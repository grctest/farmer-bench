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

---

## Enhancement pass

Re-verified against current source (source-verified, no runtime):

- G1: `yardSiting.secured = housing === 'confined'` at purchase (`registry-livestock-sales.ts:2083`);
  `repair_yard` refuses without confined housing or structure (`species-husbandry.ts:487-495`);
  `water_yard` keeps a persisted false `secured` (`:511`); deterrence fails closed on yard flags
  (`:617-632`); assignment rejects (`predation.ts:327-329`). Confirmed High.
- G2: readout projects the flat liability at `probability > 0.01`
  (`wellbeing-system.ts:447-449`), poster requires an incident with history length 1 and a
  fresh walk (`species-husbandry.ts:1408-1436`). Confirmed Medium.
- G3: dead ids are skipped for efficacy but still counted by the cap
  (`predation.ts:280-291,330-336`). Confirmed Medium.
- G4: no neighbour/premises state in `predation.ts`. Confirmed Low.
- G5: `guardian_dog` is filtered out of controls (`predation.ts:400-405`) but still accepted by
  the invariant (`invariants-livestock.ts:171-178`). Confirmed Low.
- NEW-01: walk writes the predation stamp only when the dog herd has a predation seam
  (`species-husbandry.ts:465-481`); `guardianWalkReduction` reads only that seam
  (`:590-600`); the buy path does not create it (`registry-livestock-sales.ts:2079-2088`);
  `manage_predation action=register` is a separate call (`tools/registry/predation.ts:43-49`).
- NEW-02: one zero code for all deterrence failures (`species-husbandry.ts:600-632`), water
  freshness window 2 days (`:74`) with no water alert (`:704-731`), and assign reports
  `GUARDIAN_WALK_STALE` (`predation.ts:327-329`).

Could not re-verify: nightly kill/bite frequencies and 365/730-day outcomes (runtime not
re-probed); whether a structure is available at purchase is inventory-dependent.

Read/grep queries in this pass: `guardianWalkReduction|yardSiting|assignGuardian|
guardianHerdIds|MAX_GUARDIAN_HERDS|PREDATOR_CONTROL_IDS|guardianDog`,
`repair_yard|water_yard|walk_guardian_dogs`; full reads of
`species-husbandry.ts:160-379,440-659,1390-1469`, `predation.ts:100-139,210-345,380-434`,
`registry-livestock-sales.ts:2040-2129`, `wellbeing-system.ts:160-314,415-451`,
`tools/registry/predation.ts:1-80`, `invariants-livestock.ts:155-194`,
`livestock-constants.ts` (cap greps), `animal-enterprises.ts:130-169`.

Evidence-class summary for the pass: source-verified 7 findings and all gate claims checked;
committed-artifact none; runtime-probed none; historical none relied on. No finding was
invalidated. Verdict unchanged: Partially functional.
