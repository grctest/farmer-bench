# Findings and fixes — `hill_quarter_160`

Re-derived from commit `04d291f4c`; parcel-family findings instantiated here.

## LAND-A — High [source-verified] — acquisition drops parcel features

- Where: `tools/registry/land-auctions.ts#fieldForParcel` builds fields without `parcelFeatures`; only the starting field receives them (`scenario.ts:714`).
- Why: engine irrigation/setback/program reads lose the parcel identity after a buy or auction win.
- Fix: pass and persist `parcel.features`.
- Positive regression: buying a featured parcel keeps its features and engine behavior.
- Negative regression: no feature is copied from another parcel.

## LAND-B — Medium [source-verified] — starting-lease buyout from another parcel's minimum

- Where: `tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents`.
- Fix: publish an explicit buyout term.
- Positive regression: the quote comes from this parcel.
- Negative regression: another parcel's price change has no effect.

## LAND-C — Medium [source-verified] — published rent vs bid gate

- Where: `land-auctions.ts#bid_on_land_auction` vs `get_land_auctions`.
- Fix: publish the exact reserve used by the gate.
- Positive regression: display equals `suggestedBidCents`.
- Negative regression: below-reserve still refuses.

## LAND-D — Medium [source-verified] — parcel↔field invariant gap

- Where: `state/invariants.ts#assertLand`.
- Fix: assert field existence, acreage and feature parity.
- Positive regression: parcel features imply field features.
- Negative regression: mismatched acres throw.

## LAND-E — Low [source-verified] — advisory-only land quotes

- Where: `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre`, `leaseEarlyTerminationCents`, `leaseImprovementCompensationCents`.
- Fix: label `advisory: true` or wire settlement.
- Positive regression: an advisory quote posts nothing.
- Negative regression: a settling tool posts once.

C-class economics are not established; no fixed-seed run was authorized.
