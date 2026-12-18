# Stage 4 - Housing and hygiene

`checkBarnHygiene`, night shelter and whether guarding actions mutate state.

## What works (source-verified)

- `checkBarnHygiene` is a priced, state-mutating action: it charges
  `BARN_HYGIENE_COST_CENTS` plus the bedding/clean care costs, records both care
  tasks, restores bedding to 95, re-rolls the pest count from the seed and
  stamps the hygiene day (`src/farmbench/engine/predation.ts` at ~781-817).
  It refuses without cash (`INSUFFICIENT_FUNDS`).
- Barn hygiene decays on the Night pass: bedding drops 1.5 points (floor 40) and
  pests creep up 30% of nights to a cap of 8
  (`src/farmbench/engine/predation.ts` at ~891-908).
- Bedding condition is load-bearing in three places: the predation hygiene
  factor (`src/farmbench/engine/predation.ts` at ~426-431), disease
  introduction (`~1054-1073`) and dairy mastitis bedding pressure
  (`src/farmbench/engine/livestock-tick.ts` at ~1078-1082). Pest count feeds
  introduction (`~1067`). So the hygiene loop is not cosmetic.
- Night shelter: housing assignment is persisted and capacity-capped
  (`src/farmbench/engine/housing.ts#herdHousingSeams`,
  `#checkHousingCapacity`); ranging poultry take fox raids unless
  `predatorProofed`, and confined poultry do not
  (`src/farmbench/engine/livestock-tick-helpers.ts` at ~43-63).
- Predator proofing is a priced action: `manage_livestock action=microclimate`
  charges 5,000 cents when the flag changes
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` at
  ~1236-1251, ~1262-1295).
- Guardian dogs: `guardianWalkReduction` is the cross-herd authority (0.55
  ceiling, 30-day freshness, 40% health floor, yard siting and 2-day water
  freshness) (`src/farmbench/engine/species-husbandry.ts` at ~602-643), and
  `assignGuardian` writes the bounded cross-herd link
  (`src/farmbench/engine/predation.ts` at ~301-350).
- `manage_predation` installs controls with a real cash cost and permit check
  (`src/farmbench/engine/predation.ts` at ~695-744).

## What is broken or missing for an AI agent

- **The guardian chain dead-ends.** `assign_guardian` requires
  `guardianWalkReduction(dog) > 0`, which reads the walk stamp from the
  **dog's own `predation` seam** (`src/farmbench/engine/predation.ts` at
  ~324-326, ~602-643). The `walk_guardian_dogs` chore writes that stamp only
  when `herd.predation !== undefined`
  (`src/farmbench/engine/species-husbandry.ts` at ~462-491), but a bought
  guardian dog gets only `yardSiting`, never a predation seam
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts` at ~2221-2230),
  and `register_species_detail` does not add one
  (`src/farmbench/engine/species-husbandry.ts` at ~804-823). Following the
  tool text ("buy it, walk it, then assign it") returns `GUARDIAN_WALK_STALE`.
  Even after registering the dog herd, water care older than 2 days silently
  zeroes the reduction, and no alert reports that expiry. The unit test seeds
  the dog's predation seam by hand, so the real path is untested
  (`tests/unit/engine/predation.test.ts` at ~89-107). (High, `PF-1`.)
- **No way to release a guardian.** The action list has no unassign/release, and
  the new cross-herd dedupe makes an assignment permanent while both herds
  exist (`src/farmbench/tools/registry/predation.ts` at ~42-167;
  `src/farmbench/engine/predation.ts` at ~331-338). The invariant does not
  enforce cross-herd exclusivity, only shape and per-herd dedupe
  (`src/farmbench/engine/state/invariants-livestock.ts` at ~454-461). (Medium,
  `PF-10`.)
- **Housing does not change the predation seam.** `predationRisk` never reads
  `herd.housing`/`housingId` (`src/farmbench/engine/predation.ts` at ~373-439),
  yet the predation alert tells the agent to "move to a barn or install
  controls" with enabling tool `move_herd`
  (`src/farmbench/engine/observe-alerts.ts` at ~1824-1835). Moving to a barn
  does not reduce the seam risk. (Medium, `PF-6`.)
- **The housing guide publishes dead trade-offs.** `predationTakeSharePerNight`,
  `diseaseMortalityPerDay`, `feedMultiplier`, `nightHealthBonus` and
  `housingCostCentsPerHeadDay` have no reader outside `housing.ts` (grep), while
  `get_herd_guide` publishes them
  (`src/farmbench/engine/housing.ts` at ~132-158, ~188-286;
  `src/farmbench/tools/registry/housing.ts` at ~245-251, ~1080-1082) and
  `lat.md/community-welfare.md` calls them the live trade-off. The live tick
  uses separate constants (for example `RANGE_HEALTH_BONUS`,
  `FOX_RAID_TAKE_SHARE`, `CONFINED_OUTBREAK_MORTALITY_PER_DAY`) and charges no
  confinement housing cost. (Medium, `PF-6`.)
- **Hygiene age is year-broken.** `lastHygieneDay` stores only a day-of-year
  (`src/farmbench/engine/predation.ts` at ~813), and the overdue alert subtracts
  it from the current day (`~1126-1137`); across a year boundary the alert goes
  silent for months. (Low, `PF-12`.)
- **Control condition never decays.** `conditionPct` is set to 100 at install and
  read by `controlEfficacy`, but nothing ever lowers it
  (`src/farmbench/engine/predation.ts` at ~359-364, ~721-728). (Low, `PF-16`.)

## Fix

Make `guardianWalkReduction` read the persisted `speciesDetail` walk stamp (and
surface water-care expiry), or have the walk chore create the dog's predation
stamp unconditionally; add `release_guardian`; add a housing exposure term to
`predationRisk` or change the alert remedy; consume or delete the housing matrix
fields; stamp hygiene on an absolute day; decay control condition nightly.

## Verdict

**Functional for hygiene and priced guarding, but the flagship guardian path is
unreachable as documented.**
