# Findings and fixes — `dads_place_240`

Re-derived from commit `04d291f4c`; parcel-family findings instantiated here.

## LAND-A — High [source-verified] — acquisition drops parcel features

- Where: `tools/registry/land-auctions.ts#fieldForParcel` (no `parcelFeatures`; starting fields get them at `scenario.ts:714`).
- Fix: pass and persist `parcel.features`.
- Positive regression: buying a featured parcel keeps engine-visible features.
- Negative regression: features never cross parcels.

## LAND-B — Medium [source-verified] — buyout from another parcel's minimum

- Where: `tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents`.
- Fix: explicit buyout term per parcel.
- Positive regression: own-parcel quote.
- Negative regression: other parcel changes have no effect.

## LAND-C — Medium [source-verified] — published rent vs bid gate

- Where: `land-auctions.ts#bid_on_land_auction` vs `get_land_auctions`.
- Fix: publish the exact gate value.
- Positive regression: display equals `suggestedBidCents`.
- Negative regression: below-reserve refuses.

## LAND-D — Medium [source-verified] — parcel↔field invariant gap

- Where: `state/invariants.ts#assertLand`.
- Fix: assert field existence, acreage and feature parity.
- Positive regression: parcel features imply field features.
- Negative regression: mismatched acres throw.

## LAND-E — Low [source-verified] — advisory-only land quotes

- Where: `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre`, lease termination/improvement quotes.
- Fix: label advisory or wire settlement.
- Positive regression: advisory posts nothing.
- Negative regression: settlement posts once.

No fixed-seed evidence establishes returns on a 790,000¢/acre parcel.
