# Stage 1 — Identity, catalog and discovery (`river_bottom_80`)

**Stage verdict: Fully functional** (source-verified). The parcel loads once with the specified identity, price, soil class and flood flag; both observation tools publish state/catalog-derived values. Note: the acquisition-created field loses the persisted feature (RB-01, stage 2), but discovery itself reads it correctly.

## Persona / evidence

Seed `1`, default/standard ruleset, `standard` opening, 365-day horizon. Runtime not re-probed. Evidence: source-verified + catalog committed-artifact.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `get_field_status` (observability domain, order 1.5, phase `*`) | Generated schema; provider-visible; `'*'` in all phases; alias `field_id`/`fieldId` | Reads `field.soilClass`, catalog-or-field `parcelFeatures`, publishes `floodRisk`, `floodRiskNote`, `parcelFeatures`; read-only, no mutation | `tools/registry/observability.ts#get_field_status` (498–615) | source-verified |
| Exposed | `get_land_auctions` (leases domain, order 106, phase `*`) | Generated schema; provider-visible; `'*'` | Merges catalog lots with recorded lots; publishes `soilClass`, `parcelFeatures`, `floodRisk`, `programEligible`, `reserveCentsPerAcre`, `engineReserveCentsPerAcre`, neighbour bids, `windowCode`, `daysUntilClose` | `tools/registry/land-auctions.ts#landAuctionsToolEntries` (120–292) | source-verified |
| Reachable | catalog load | `loadParcelCatalog()` → `parseParcelCatalog()` validates TypeBox `ParcelSchema`, unique ids, one starting lease | `parcels.json` row: id `river_bottom_80`, acres 80, soil_class `A`, features `["flood_risk"]`, `purchase_price_cents_per_acre: 520000`, `starting_lease: false`, provenance `estimate`/`low` | `catalog/data/parcels.json`, `catalog/parcels.ts#parseParcelCatalog` (104–155) | committed-artifact + source-verified |
| Reachable | `LandParcelState` shape | Exported interface (no tool schema) | Carries `parcelId`, `acres`, `soilClass`, `tenure`, `annualRentCents`, optional `marketValueCents`/`mortgageBalanceCents`; `Tenure` is exactly `owned|leased` | `engine/state/land-state.ts#LandParcelState` (14–25) | source-verified |
| Reachable | `FieldState` shape | Exported interface | `id`, `parcelId`, `acres`, `soilClass`, optional `parcelFeatures` (opening fields carry catalog features), `soil`, `drainage`, `fieldHistory`, `zones`, `zoneHistories` | `engine/state/field-state.ts#FieldState` (31–268) | source-verified |
| Executed | catalog → registry lookup | `TOOL_BY_NAME` frozen index throws on duplicate name at construction; `providerVisibleTools()` hides placeholders | No duplicate registration for the two read tools; both provider-visible | `tools/registry.ts#TOOL_BY_NAME` (908–913), `#providerVisibleTools` (968–973) | source-verified |
| Effective | state-derived, not caller-labeled | Read tools accept only identity/filter/paging keys (plus `detail`) | `get_field_status` uses `field.soilClass`/catalog feature list; `get_land_auctions` uses `parcel.soil_class`/`parcel.features`. No caller price/soil-class label is trusted | `observability.ts:540, 600–615`; `land-auctions.ts:234–245` | source-verified |
| Observable | flood-risk flag & high-value A ground | `get_field_status` publishes `floodRisk: true` + advisory note; `get_land_auctions` publishes `floodRisk: true`, `soilClass: "A"`, per-acre reserve | Rejection/unknown field returns `UNKNOWN_ID`/`UNKNOWN_FIELD`, non-destructive | `observability.ts:605–611`; `land-auctions.ts:239–241` | source-verified |
| Settled | NAV identity | `computeNav` → `landMarketValueCents` counts owned parcels' `marketValueCents`; leased parcels contribute contracted rent via obligations | No settlement performed by discovery reads | `scoring.ts#landMarketValueCents` (1505–1516), `#contractedLeaseRentCents` (1523) | source-verified |
| Invariant | unique parcel id | `parseParcelCatalog` rejects duplicate ids; `assertStateInvariants` checks unique `land.parcels[].parcelId` | Catalog uniqueness at load; state uniqueness at tick | `catalog/parcels.ts:119–126`; `state/invariants.ts:1359` | source-verified |

## Complete trace

- `parseParcelCatalog` loads `parcels.json`, validates the closed `ParcelSchema` (soil classes `A+`/`A`/`B+`/`B`/`C`; features include `flood_risk`), rejects duplicate ids and enforces exactly one starting lease of 40 acres. `river_bottom_80` is row 2 of 6, arriving once with 80 acres, class A, `["flood_risk"]`, no starting lease, 520,000¢/acre, provenance `estimate`/`low` (source-verified; committed-artifact values).
- `LandParcelState` carries every field the prompt names; `Tenure = 'leased' | 'owned'` exactly. `FieldState.parcelFeatures` is an optional seam stamped at opening for the starting field (`scenario.ts:714`), absent by default on acquired fields (see RB-01).
- `get_field_status` (phase `*`, order 1.5) resolves `catalogParcel?.features ?? field.parcelFeatures` and emits `soilClass`, `parcelFeatures`, `floodRisk: true` and a conservative advisory note for this parcel. `get_land_auctions` (order 106, phase `*`) resolves the catalog parcel for each lot and emits `soilClass: "A"`, `parcelFeatures: ["flood_risk"]`, `floodRisk: true`, plus state-derived reserve/neighbour/window fields. Both are provider-visible and pass phase/domain gating with no hidden prerequisite.
- All published identity/price/soil values are catalog- or state-derived; no caller label can change soil class or price. No narrative or helper without a live caller is relied upon for this stage.

## Findings for this stage

None at discovery. The persisted-feature loss is recorded in RB-01 (stage 2), and the invariant gap in LAND-D (stage 12).
