# Stage 1 — Identity, catalog and discovery (`hill_quarter_160`)

**Stage verdict: Fully functional.** The catalog row loads once with the published identity and price; `LandParcelState` and `FieldState` carry the fields; field and auction reads publish soil class and state-derived prices. No caller label can override the price.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Catalog row is 160 ac / class C / 340,000¢ per acre / `features: []` / no starting lease | source-verified, committed-artifact | `catalog/data/parcels.json:30-38` |
| `parseParcelCatalog` enforces unique ids, rent-or-price, and 40 starting-lease acres | source-verified | `catalog/parcels.ts#parseParcelCatalog:113-155` |
| `LandParcelState` carries acres/soilClass/tenure/annualRent/marketValue/mortgage | source-verified | `engine/state/land-state.ts#LandParcelState:17-25` |
| `FieldState` carries acres/soilClass/parcelFeatures/soil/drainage | source-verified | `engine/state/field-state.ts#FieldState:31-52` |
| `get_field_status` publishes `soilClass`, erosion, stone, compaction, WFPS | source-verified | `tools/registry/observability.ts:600,640,648,637,675` |
| `get_land_auctions` publishes `soilClass`, parcel features, engine reserve | source-verified | `tools/registry/land-auctions.ts:229-271` |
| Prices are state-derived, not caller labels | source-verified | `tools/registry/leases.ts#buy_land:824-848`, `#sell_land:1131-1171`; `land-auctions.ts#bid_on_land_auction:381-395` |

## Complete trace

- **Public tool/action + exact schema.** `get_land_auctions` (domain `leases`, phase `*`, order 106, no declared schema → generated closed schema from the shared fallback vocabulary, which includes `parcelId`, `soilClass`, `opening_bid_cents`, `reserve_price_cents`, `rent_cents_per_acre`, `catalog`): `landAuctionsToolEntries[0]`. `get_field_status` (domain `observe`, phase `*`, generated closed schema with `field_ids`/`fieldIds`/`fieldId`/`cursor`/`limit`/`include_zones`): `observability.ts:498-524`. Neither is a placeholder; `isAgentAdmitted` passes both (`registry.ts#isAgentAdmitted:962-964`).
- **Registration and availability predicate.** Exactly one registry entry per name (duplicate names throw at `TOOL_REGISTRY` construction, `registry.ts:908-917`). No `prerequisite` or `available` predicate on either tool, so `availableToolsForState` admits them in every interactive phase (`registry.ts#availableToolsForState:1054-1088`).
- **Handler.** `get_land_auctions` merges catalog auction definitions with recorded lots and joins the catalog parcel by `parcel_id` (`land-auctions.ts:135-272`). `get_field_status` maps state fields to rows (`observability.ts:536-575`).
- **Engine mutation.** Read-only; neither handler writes state (`code: 'OK'`, `state` returned unchanged).
- **Scheduler/Night caller.** None; reads are on-demand. `buildObservation` also projects field/auction views (`engine/observe.ts#buildObservation:4013`).
- **Persisted state and invariants.** Catalog loaded through `loadParcelCatalog` → `parseParcelCatalog`; `assertStateInvariants` runs on state writes (`engine/state/invariants.ts#assertStateInvariants:127`).
- **Observation/alert.** `soilClass: 'C'` is published for the field and for the auction lot; `get_field_status` additionally publishes `erosionLossKgHa`, `stoneLoad`, `compaction`, `trafficabilityReason`, `waterFilledPoreSpace`. `get_land_auctions` publishes `soilClass` and `engineReserveCentsPerAcre`; because `features: []`, it publishes no `parcelFeatures`/`floodRisk` for this parcel (see HQ-03 in `findings-and-fixes.md`).
- **Ledger/NAV settlement.** Discovery posts nothing. All price reads use `parcelSaleQuoteCents`/`leaseAuctionReserveCentsPerAcre` over persisted or catalog truth (`parcel-transfers.ts#parcelSaleQuoteCents:135-144`, `lease-engine.ts#leaseAuctionReserveCentsPerAcre:791-813`).
- **Exact symbols.** `catalog/data/parcels.json`, `catalog/parcels.ts#parseParcelCatalog`, `engine/state/land-state.ts#LandParcelState`, `engine/state/field-state.ts#FieldState`, `tools/registry/observability.ts:600`, `tools/registry/land-auctions.ts:234`, `tools/registry/leases.ts:824`.

## Notes / caveat

The catalog provenance is `estimate`/`low` (committed-artifact, not calibrated); the 340,000¢/acre figure is a published listing, not an independent appraisal. There is no duplicate `hill_quarter_160` entry and no placeholder/shadow registration. The only discovery shortfall is HQ-03 (no pre-acquisition erosion/slope disclosure), which is carried into Stage 10's finding set rather than blocking this stage.
