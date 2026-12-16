# Findings and fixes — `home_place_40`

Re-derived from commit `04d291f4c`. These findings are shared by every parcel prompt in this batch and instantiated for `home_place_40`.

## LAND-A — High [source-verified] — acquisition drops parcel features

- Where: `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (lines 45-69) returns a field with no `parcelFeatures`; `buy_land`/auction wins use it. The starting field gets features at `src/farmbench/engine/scenario.ts:714`.
- Why: a bought `irrigated_120` loses `irrigation_pivot` at the engine level (`water-operations.ts#isPivotField` reads `field.parcelFeatures`), a bought river-bottom field loses the flood setback/advisory, and a CRP strip loses `program_eligible`. Observability can fall back to the catalog, so the UI can disagree with the engine.
- Fix: pass the catalog `parcel.features` into `fieldForParcel` and persist them on the field.
- Positive regression: after buying `irrigated_120`, `field.parcelFeatures` contains `irrigation_pivot` and pivot service is available.
- Negative regression: a parcel with no features gets an empty list, not another parcel's features.

## LAND-B — Medium [source-verified] — starting-lease buyout priced from another parcel

- Where: `src/farmbench/tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents` takes the minimum `purchase_price_cents_per_acre` of the whole catalog; `home_place_40`'s own price is null.
- Why: the buyout price (180,000¢, the CRP strip) is unrelated to this parcel's soil/value; it is disclosed as `catalog_minimum_published_price` but is still an arbitrary transfer price.
- Fix: add an explicit buyout price to the starting-lease parcel row (or derive from soil/acres with a documented formula).
- Positive regression: the buyout price comes from `home_place_40`'s own term.
- Negative regression: changing another parcel's price does not change this buyout.

## LAND-C — Medium [source-verified] — published auction rent can differ from the bid gate

- Where: `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction`: for rent lots the reserve is `definition.rent_cents_per_acre ?? engineReserveCentsPerAcre` when the parcel has no purchase price, else the engine reserve, while `get_land_auctions` can publish the catalog rent.
- Fix: publish the exact gate value and label the catalog figure separately.
- Positive regression: displayed reserve equals the below-reserve rejection's `suggestedBidCents`.
- Negative regression: a bid below the engine reserve still refuses.

## LAND-D — Medium [source-verified] — no parcel↔field parity invariant

- Where: `src/farmbench/engine/state/invariants.ts#assertLand` checks only owned market value and leased mortgage.
- Fix: assert field existence, acreage agreement and feature parity for every parcel.
- Positive regression: a pivot parcel implies a pivot-capable field.
- Negative regression: mismatched acres throw.

## LAND-E — Low [source-verified] — advisory-only land-rights quotes

- Where: `parcel-transfers.ts#drainageAssessmentCents`, `#seedProductionContractCents`, `#practicePremiumCentsPerAcre`, `lease-engine.ts#leaseEarlyTerminationCents`, `#leaseImprovementCompensationCents` have quote/readout callers but no cash settlement.
- Why: the docs say advisory; agents may over-trust the numbers.
- Fix: label them `advisory: true` in the response or wire a settlement.
- Positive regression: an advisory quote is labelled and posts nothing.
- Negative regression: a tool that claims settlement does post exactly once.

## Economic verdict

Not verifiable: catalog provenance is `estimate`/`low`, and no fixed-seed 365-day run was authorized. Source cannot establish parcel profitability.
