# Stage 01 — Identity, catalog and discovery

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-10, F-11.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | Catalog loads all six parcels with published acres/soil class/price | `catalog/data/parcels.json; catalog/parcels.ts#parseParcelCatalog` | committed-artifact + source-verified | PASS |
| 2 | LandParcelState carries tenure/acres/soil/rent/market/mortgage fields | `engine/state/land-state.ts#LandParcelState` | source-verified | PASS |
| 3 | Starting state seeds exactly one leased parcel (home_place_40) | `engine/scenario.ts#buildStartingState` | source-verified | PASS |
| 4 | Soil class and rent are state-derived, not caller labels | `catalog/parcels.ts#parseParcelCatalog; scenario.ts#buildStartingState` | source-verified | PASS |
| 5 | Parcel features are exposed by get_field_status / get_land_auctions | `tools/registry/observability.ts#get_field_status; land-auctions.ts#get_land_auctions` | source-verified | FAIL — F-10 |
| 6 | Catalog per-acre rent quoted as annual rent | `scenario.ts#buildStartingState l.349` | source-verified | FAIL — F-11 |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: tools/registry.ts#TOOL_REGISTRY; one entry each for get_field_status (domain observe, phase *) and get_land_auctions (leases, *).
2. Schema: exportToolSchemas projects closed input schemas; get_field_status admits field_ids/include_zones; get_land_auctions is read-only.
3. Availability: availableToolsForState filters by phase and prerequisites; both are phase-* and provider-visible.
4. Handler: observability.ts#get_field_status reads field rows; land-auctions.ts#get_land_auctions joins catalog lots.
5. Engine mutation: none (read-only readers).
6. Scheduler/Night: none.
7. Observation: rows include soilClass, soil, drainage, zones, fieldHistory (get_field_status); lots include acres/reserve/rent (get_land_auctions).
8. Ledger/NAV: none directly; soil state feeds scoring.ts#environmentalQualityBreakdown.
9. Invariants: state/invariants.ts#assertStateInvariants validates parcel numeric fields but not feature labels.

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
Parcel-specific: identity is verified from the committed catalog; feature-level discovery fails where the feature has no reader.

## Stage findings

- **F-10** (Medium) — Observation does not expose parcel-level features or auction soil class
- **F-11** (Medium) — Starting lease rent is 12% of the catalog per-acre figure

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
