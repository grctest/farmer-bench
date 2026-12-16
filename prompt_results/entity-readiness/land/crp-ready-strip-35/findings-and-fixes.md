# Findings and fixes — `crp_ready_strip_35`

Re-derived from commit `04d291f4c`.

## LAND-A — High [source-verified] — a bought strip loses `program_eligible`

- Where: `tools/registry/land-auctions.ts#fieldForParcel` omits `parcelFeatures`.
- Why: engine program/setback reads that use `field.parcelFeatures` no longer see the flag after acquisition, while the catalog readout can still display it.
- Fix: pass and persist `parcel.features`.
- Positive regression: after buying the strip, the field carries `program_eligible`.
- Negative regression: features are not copied across parcels.

## CRP-B — Medium [source-verified] — CRP effects are display-only and have no NAV bucket

- Where: `src/farmbench/engine/programs.ts#crpEnrollmentEffects` is used by the `enroll_crp` response; `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` recomputes rent/withholding from persisted enrollment; `scoring.ts#computeNav` has no CRP bucket.
- Why: an agent cannot reconcile the quoted enrollment effects to the Night settlement, and enrolled acres contribute no distinct NAV.
- Fix: return the same state-derived effects from both paths (one helper), and either add a CRP contract NAV bucket or document the exclusion.
- Positive regression: the enrollment quote equals the Night posting for the same state.
- Negative regression: a planted cash crop withholds the rent and adds the breach fine exactly once.

## LAND-B / LAND-C / LAND-D / LAND-E

- LAND-B (Medium): buyout from another parcel's minimum (`leases.ts#startingLeaseBuyoutPricePerAcreCents`).
- LAND-C (Medium): published rent vs bid gate (`land-auctions.ts#bid_on_land_auction`).
- LAND-D (Medium): parcel↔field parity absent from `state/invariants.ts#assertLand`.
- LAND-E (Low): advisory-only land quotes (`drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre`, lease termination/improvement quotes).

Each carries the same positive/negative regressions as the parcel-family findings: own-parcel pricing, exact gate display, parcel/field parity, and advisory labels that post nothing.

## Verified present

`fsaEligibilityForState` is state-derived and reachable through the programs tools; `crpRentalNight` is the Night settlement with breach withholding and clawback. No fixed-seed CRP economics evidence exists.
