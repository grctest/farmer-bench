# Stage — Identity, catalog and discovery — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Parcel loads once from catalog | SV | `catalog/data/parcels.json; catalog/parcels.ts#parseParcelCatalog` | PASS — row present, state-derived fields |
| Acres/soil/tenure/rent/value/mortgage fields | SV | `engine/state/land-state.ts#LandParcelState; field-state.ts#FieldState` | PASS |
| Soil class and features observable | SV | `tools/registry/observability.ts#get_field_status:535-549; land-auctions.ts:187-198` | PASS (FIXED) |
| Caller cannot forge price/soil | SV | `leases.ts#buy_land:558-575; land-auctions.ts:298-367` | PASS — engine quote, ignoredArgs |

## Complete trace

- **Tool**: `get_field_status`, `get_land_auctions` — one registry entry each, provider-visible (registry/observability.ts:441; registry/land-auctions.ts:121).
- **Schema**: `parcelId`/`parcel_id` aliases; exported schema admits the read actions; no placeholder registration.
- **Availability**: `availableToolsForState` exposes both reads in M/A/E phases with no hidden prerequisite.
- **Handler**: Engine catalog lookup overlays persisted parcel state; caller price keys are filtered into `ignoredArgs`.
- **Mutation**: No mutation on the read path; land state is seeded once from `parseParcelCatalog`.
- **Night**: No Night caller required for discovery; zone/alerts are refreshed by observe-views.ts:2655.
- **State**: `LandParcelState` (parcelId, acres, soilClass, tenure, annualRentCents, marketValueCents, mortgageBalanceCents) is persisted and invariant-checked for duplicate ids (invariants.ts).
- **Observation**: `get_field_status` returns soilClass, parcelFeatures (floodRisk / programEligible), trafficabilityReason; `get_land_auctions` returns engineReserveCentsPerAcre.
- **Ledger**: None on read; NAV consumes owned-parcel market value at scoring.ts#computeNav.

## Open findings for this stage

- `L-01` (see `findings-and-fixes.md`)
- `L-07` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/data/parcels.json`, `tools/registry/land-auctions.ts#get_land_auctions`. No dispatcher probe, live provider, `bun test` or full suite was run.
