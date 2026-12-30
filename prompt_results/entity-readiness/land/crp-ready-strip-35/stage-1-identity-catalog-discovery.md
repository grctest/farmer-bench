# Stage 1 — Identity, catalog and discovery

## Scope

`crp_ready_strip_35` identity, catalog loading, persisted land state and discovery through `get_field_status` / `get_land_auctions`.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical `buildStartingState` opening, 365-day horizon. No runtime probe was run.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Identity | Pass | `src/farmbench/catalog/data/parcels.json:52-59` — id `crp_ready_strip_35`, name "CRP-ready strip", 35 acres, soil class `C`, feature `program_eligible`, `starting_lease: false`, `purchase_price_cents_per_acre: 180000`, `annual_rent_cents_per_acre: null`. | source-verified |
| Loader | Pass | `src/farmbench/catalog/parcels.ts#parseParcelCatalog` validates through `ParcelCatalogSchema` and the closed `ParcelFeatureSchema`; `loadParcelCatalog` reads `data/parcels.json`. | source-verified |
| Land state shape | Pass | `src/farmbench/engine/state/land-state.ts#LandParcelState` carries `parcelId`, `acres`, `soilClass`, `tenure`, `annualRentCents`, optional `marketValueCents` and `mortgageBalanceCents`. | source-verified |
| Field state shape | Pass with caveat | `src/farmbench/engine/state/field-state.ts#FieldState` has `parcelFeatures`; acquired fields do not populate it (CRP-09). | source-verified |
| Auction catalog | Pass | `src/farmbench/catalog/data/land-auctions/auctions.json` — `auction_crp_ready_sale`, parcel `crp_ready_strip_35`, kind `sale`, reserve 6,300,000¢, opens day 120, closes day 135, 5% neighbour increment. | source-verified |
| Public read: field | Partial | `get_field_status` (`src/farmbench/tools/registry/observability.ts:504`, order 1.5, domain `observe`, phase `*`, generated schema; accepts `fieldId`/`field_id`, `field_ids[]`, cursor and `include_zones`). Publishes `soilClass`, `parcelFeatures` and `programEligible` by catalog fallback. It does **not** publish CRP conservation use or an unenrolled enrollment opportunity (CRP-06). | source-verified |
| Public read: auctions | Pass | `get_land_auctions` (`src/farmbench/tools/registry/land-auctions.ts:107`, domain `leases`, phase `*`, no required arguments). Publishes `soilClass`, `parcelFeatures`, `programEligible`, `reservePriceCents` 6,300,000 and `reserveCentsPerAcre` 180,000 for the sale lot. | source-verified |
| State-derived values | Pass | Price and soil class come from the catalog record; `get_field_status` reads `field.soilClass`; no caller price is accepted by the acquisition reads. | source-verified |
| Duplicate registration / shadowing | Pass | One `TOOL_REGISTRY` entry each for `get_field_status` and `get_land_auctions`; `availableToolsForState` admits them in every phase in the active leases/observe domains. | source-verified |
| Mutation / ledger / NAV | None | Read-only stage; no ledger posting or NAV mutation. | source-verified |
| Observation / recoverability | Partial | Reads name the field and parcel correctly, but the only CRP enrollment signal is `get_programs` after enrollment; no `enroll_crp` opportunity is projected for an eligible unenrolled parcel. | source-verified |

## Outcome

**Partially functional.** The parcel identity and discovery are source-complete, but conservation-use observation is incomplete (CRP-06) and newly acquired fields omit persisted `parcelFeatures` (CRP-09).

## Findings referenced

CRP-06, CRP-09.
