# Stage 1 — Identity, catalog and discovery

**Stage verdict: Partially functional.** The parcel loads once with the correct identity and premium price, and both observation tools publish A+ soil and the pivot feature. The acquired *field* loses its `parcelFeatures` marker (F1), so the state-level identity is weaker than the readout.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. All claims source-verified; runtime not re-probed.

## Complete trace

- **Public tools / actions:** `get_field_status` (observe, phase `*`, order 1.5, `input-schema-fallbacks.json` keys include `fieldId/field_ids/include_zones/cursor/limit`); `get_land_auctions` (leases, phase `*`, order 106).
- **Registration / availability:** single entries in `tools/registry/observability.ts#getFieldStatus` and `tools/registry/land-auctions.ts#landAuctionsToolEntries`; `tools/registry.ts#TOOL_REGISTRY` assembles once, `#providerVisibleTools`/`#exportToolSchemas` expose them, `#availableToolsForState` admits by phase (no domain gate for land reads).
- **Loader / state:** `catalog/parcels.ts#loadParcelCatalog → #parseParcelCatalog` validates `parcels.json`; `irrigated_120` row = 120 acres, `soil_class: A+`, `features: ["irrigation_pivot"]`, `purchase_price_cents_per_acre: 680000`, `annual_rent_cents_per_acre: null`, `starting_lease: false`. `parseParcelCatalog` rejects duplicate ids, requires exactly 40 starting-lease acres, and at least one of rent/purchase price per parcel. `engine/state/land-state.ts#LandParcelState` carries `parcelId, acres, soilClass, tenure, annualRentCents, marketValueCents?, mortgageBalanceCents?`; `engine/state/field-state.ts#FieldState` carries `parcelFeatures?`.
- **Handler / engine mutation:** none for reads. `get_field_status` resolves features as `catalogParcel?.features ?? field.parcelFeatures` (`observability.ts:540`) and publishes `soilClass` (600) and `parcelFeatures` (604); `get_land_auctions` publishes `soilClass` and `parcelFeatures: [...parcel.features]` (`land-auctions.ts:234–245`). `water-rights.ts#parcelSupportsIrrigation` returns true when features include `irrigation_pivot` or `home_yard` (185–193).
- **Mutation path defect:** `buy_land` (`leases.ts:984–995`) and `fieldForParcel` (`land-auctions.ts:45–69`) omit `parcelFeatures`, so a field acquired for this parcel does not satisfy `parcelSupportsIrrigation` from state (F1).
- **Invariants:** `assertStateInvariants` → `assertLand` checks only owned market value / leased mortgage; no parity check (F3).
- **Observation / ledger:** A+ class and pivot feature are visible in both readouts; no caller-supplied soil class or price is accepted by either read path.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| One `irrigated_120` row, 120 ac, A+, pivot, 680,000¢/ac | `catalog/data/parcels.json` | source-verified |
| Loader validates ids/starting lease/price-or-rent | `catalog/parcels.ts#parseParcelCatalog` | source-verified |
| LandParcelState fields present | `engine/state/land-state.ts#LandParcelState` (17–25) | source-verified |
| A+ and pivot published by both tools | `observability.ts:600,604`; `land-auctions.ts:234–245` | source-verified |
| `parcelSupportsIrrigation` true for pivot | `water-rights.ts#parcelSupportsIrrigation` | source-verified |
| Acquired field drops `parcelFeatures` | `leases.ts:984–995`; `land-auctions.ts:45–69` | source-verified (F1) |
| No parcel↔field invariant | `state/invariants.ts#assertLand` | source-verified (F3) |

**Findings:** F1 (High), F3 (Medium).
