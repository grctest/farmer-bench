# Stage 9 - Profit, invariants and repeatability (`pit`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: not verifiable (runtime); technical invariants present

Mass/cash invariants exist and persist, but no fixed-seed 365-day run was
executed, so repeatability, terminal state and entity profitability cannot be
claimed. Source arithmetic is reported separately.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Mass conservation | `assertManureStorageMassConservation` - `state/manure-invariants.ts:322-361` | source-verified |
| Storage record invariants | `assertManureStorageState` - `state/invariants-extra.ts:1138-1238`; asserted `state/invariants.ts:187-188` | source-verified |
| MMP plan invariant | `assertManureManagementPlanState` - `state/manure-invariants.ts:127-320`; asserted `invariants.ts:592-596` | source-verified |
| Facility NAV asset | `manureFacilityNavValueCents` - `scoring-nav-helpers.ts:58-70`; included `scoring.ts:623,653` | source-verified |
| Filing-fee liability | `complianceLiabilityNavValueCents` - `scoring-nav-helpers.ts:81-91`; added to obligations `scoring.ts:624-626` | source-verified |
| Haul revenue | `MANURE_PROVISIONAL_CENTS_PER_KG=1.2` `manure-storage.ts:720`; freight `elevator.ts:105-117` | source-verified |

## Source-derived economics (not a run)

- Registration: 1.2c/kg capacity (pit), e.g. 10,000 kg = 120,000c.
- Overflow: 12,000c per facility per overflow episode.
- Haul: revenue 1.2c/kg. At ~22,680 kg/load and 18 km, one load yields
  ~27,216c revenue against ~3,330c freight, a positive provisional margin.
- MMP: 25,000c initial filing plus 1,500-50,000c/year annual fee above 500 AU;
  10% late penalty capped at 45,000c.
- The 24-haul/year cap moves at most ~544,000 kg/year by haul, so a large herd
  must also spread to fields or compost; this is a loop-design note, not a
  proven defect.

## What is unproven

- Whether a fixed-seed 365-day run reaches a terminal state without harness
  faults (not probed). PIT-01 is a concrete fault path that such a run could
  hit.
- Whether nutrients returned to fields offset facility, hauling, fee and fine
  costs for the entity.
