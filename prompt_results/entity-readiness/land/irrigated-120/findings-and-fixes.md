# Findings and fixes — `irrigated_120`

Re-derived from commit `04d291f4c`.

## LAND-A — High [source-verified] — a bought pivot parcel loses `irrigation_pivot`

- Where: `tools/registry/land-auctions.ts#fieldForParcel` (no `parcelFeatures`); starting fields get them at `scenario.ts:714`.
- Why: `water-operations.ts:647` and water tool gates read `field.parcelFeatures`, so pivot service/winterise identity can vanish after acquisition even though the catalog readout still shows the feature.
- Fix: pass and persist `parcel.features` in `fieldForParcel`.
- Positive regression: after buying `irrigated_120`, `field.parcelFeatures` includes `irrigation_pivot` and `parcelSupportsIrrigation` is true in the engine.
- Negative regression: a non-pivot parcel does not gain pivot service.

## LAND-B — Medium [source-verified] — buyout from another parcel

- Where: `tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents`.
- Fix: explicit buyout term per parcel.
- Positive regression: quote from this parcel's row.
- Negative regression: another parcel's price change has no effect.

## LAND-C — Medium [source-verified] — published rent vs bid gate

- Where: `land-auctions.ts#bid_on_land_auction` vs `get_land_auctions`.
- Fix: publish the exact gate value.
- Positive regression: display equals `suggestedBidCents`.
- Negative regression: below-reserve refuses.

## LAND-D — Medium [source-verified] — parcel↔field invariant gap

- Where: `state/invariants.ts#assertLand`.
- Fix: assert field existence, acreage and feature parity.
- Positive regression: a pivot parcel implies a pivot field.
- Negative regression: mismatched acres throw.

## LAND-E — Low [source-verified] — advisory-only quotes

- Where: `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre`, lease termination/improvement quotes.
- Fix: label advisory or wire settlement.
- Positive regression: advisory posts nothing.
- Negative regression: settlement posts once.

No fixed-seed irrigation profit evidence exists.
