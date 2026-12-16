# Findings and fixes — `river_bottom_80`

Re-derived from commit `04d291f4c`; shared with the parcel family.

## LAND-A — High [source-verified] — acquired fields lose `flood_risk`

- Where: `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (no `parcelFeatures`; catalog features are only on the starting field at `scenario.ts:714`).
- Why: flood setbacks/advisories and `parcelSupportsIrrigation` read `field.parcelFeatures` in the engine, so a bought river-bottom field behaves like generic ground even though the UI can fall back to the catalog.
- Fix: pass `parcel.features` into `fieldForParcel` and persist them.
- Positive regression: after buying `river_bottom_80`, `field.parcelFeatures` contains `flood_risk` and the setback applies.
- Negative regression: another parcel's features are not copied.

## LAND-B — Medium [source-verified] — buyout price from another parcel

- Where: `tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents` (minimum of all catalog purchase prices).
- Fix: publish an explicit buyout term for the starting-lease parcel.
- Positive regression: the quote comes from this parcel's row.
- Negative regression: another parcel's price change does not move it.

## LAND-C — Medium [source-verified] — published rent vs bid gate

- Where: `tools/registry/land-auctions.ts#bid_on_land_auction` reserve selection versus the `get_land_auctions` display.
- Fix: publish the exact gate value.
- Positive regression: display equals `suggestedBidCents`.
- Negative regression: a below-reserve bid still refuses.

## LAND-D — Medium [source-verified] — parcel↔field invariant gap

- Where: `src/farmbench/engine/state/invariants.ts#assertLand`.
- Fix: assert field existence, acreage and feature parity.
- Positive regression: a flood-risk parcel implies a flood-risk field.
- Negative regression: mismatched acres throw.

## LAND-E — Low [source-verified] — advisory-only land quotes

- Where: `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre`, `leaseEarlyTerminationCents`, `leaseImprovementCompensationCents` (quote callers, no cash settlement).
- Fix: label `advisory: true` or wire settlement.
- Positive regression: an advisory quote posts nothing.
- Negative regression: a settling tool posts exactly once.

## Economic verdict

Not verifiable: estimate/low catalog provenance and no authorized fixed-seed run.
