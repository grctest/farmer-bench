# Stage 9 - Profit, invariants and repeatability (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: not verifiable (runtime); technical invariants present

Mass/cash invariants exist and persist, but no fixed-seed 365-day run was
executed, so repeatability, terminal state and entity profitability cannot be
claimed.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Mass conservation | `assertManureStorageMassConservation` - `state/manure-invariants.ts:322-361` | source-verified |
| Storage invariants | `assertManureStorageState` - `state/invariants-extra.ts:1138-1238`; asserted `state/invariants.ts:187-188` | source-verified |
| MMP plan invariant | `assertManureManagementPlanState` - `state/manure-invariants.ts:127-320`; asserted `invariants.ts:592-596` | source-verified |
| Facility NAV asset | `manureFacilityNavValueCents` - `scoring-nav-helpers.ts:58-70`; included `scoring.ts:623,653` | source-verified |
| Filing-fee liability | `complianceLiabilityNavValueCents` - `scoring-nav-helpers.ts:81-91`; obligations `scoring.ts:624-626` | source-verified |
| Haul revenue | `MANURE_PROVISIONAL_CENTS_PER_KG=1.2` `manure-storage.ts:720`; freight `elevator.ts:105-117` | source-verified |

## Source-derived economics (not a run)

- Registration: 0.8c/kg capacity for a lagoon, e.g. 20,000 kg = 160,000c.
- Overflow: 18,000c per facility per overflow episode (largest kind).
- Haul: revenue 1.2c/kg; ~22,680 kg/load at 18 km yields ~27,216c revenue
  against ~3,330c freight.
- Construction review: at 1,000 AU (20,000 kg lagoon capacity) a $250 permit
  fee applies on filing, and a 25,000c penalty accrues if no review is recorded
  90 days after filing.
- MMP: 25,000c initial filing plus 1,500-50,000c/year annual fee; 10% late
  penalty capped at 45,000c.

## What is unproven

- A fixed-seed 365-day run reaching a terminal state without harness faults
  (not probed); LAG-01 is a concrete fault path.
- Whether returned nutrients offset facility, hauling, fee and fine costs.
