# Stage 1 — Identity, catalog and discovery

Run identity for this audit: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class for every row: **source-verified** (no runtime probe).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status` (obs, `phase: '*'`) and `get_land_auctions` (leases, `phase: '*'`) are single registry entries; `buy_land`/`create_lease` etc. in `leases.ts` |
| Reachable | pass | both read tools are phase `'*'` with no availability predicate or domain prerequisite |
| Executed | not probed | handlers read state/catalog directly; no write |
| Effective | pass (with caveat) | parcel identity, soil class and price are catalog/state-derived; prices are not caller labels |
| Observable & recoverable | partially | soil class and slope published; erosion exposure on a fresh unmanaged parcel is `null`/0 (see F5) |
| Settled & durable | pass | parcel record persists in `state.land.parcels`; schema is in `LandParcelState` |
| Repeatable & economical | n/a | discovery stage |

## Evidence matrix

| Step | Public tool/action | Schema / registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Catalog load | — | `ParcelCatalogSchema` (`schema_version: 1`, `parcels[]` min 1) | — | — | — | unique ids, required start lease | — | — | `catalog/parcels.ts#parseParcelCatalog`, `#loadParcelCatalog` | source-verified |
| Parcel record | — | `ParcelSchema` requires id/name/acres/soil_class/features/starting_lease/rent/price/provenance; enum soil class includes `C` | — | — | — | `parcels.json` `hill_quarter_160`: 160 ac, `C`, features `[]`, 340000¢/ac, rent null | — | — | `catalog/data/parcels.json`, `catalog/parcels.ts#ParcelSchema` | source-verified |
| Parcel state shape | — | — | — | — | — | `LandParcelState` = parcelId, acres, soilClass, tenure, annualRentCents, optional marketValueCents, optional mortgageBalanceCents | — | owned market value / leased rent liability read in scoring | `state/land-state.ts#LandParcelState`, `state/types.ts` | source-verified |
| Field read | `get_field_status` | single registry entry at order 1.5, `domain: observe`, `phase: '*'` | `observability.ts` handler | none | none | reads `state.fields` | returns `soilClass`, `trafficabilityReason`, `waterFilledPoreSpace`, `compaction`, `stoneLoad`, `limeStatus`, `drainage`, `tileInstalled`, `tileBlowout`, `effectiveDrainageMmPerDay`, `erosionLossKgHa` | — | `tools/registry/observability.ts` (`get_field_status`), `observe-views.ts:5311`, `observability.ts:621-746` | source-verified |
| Auction read | `get_land_auctions` | single registry entry at order 106, `domain: leases`, `phase: '*'` | `land-auctions.ts` handler | none | `financial-lifecycle.ts` closes expired lots | reads `state.landAuctions.lots`, merges catalog auctions | returns `soilClass: 'C'`, `parcelFeatures` omitted when `[]`, `reserveCentsPerAcre: 24500` | — | `tools/registry/land-auctions.ts` (`get_land_auctions`), `lease-engine.ts#closeExpiredLandAuctions` | source-verified |
| Price source | `buy_land` | input schema `parcelId`/`parcel_id`, `financed`, `amountCents`, `dryRun`; no price field | `leases.ts#buy_land` | ledger `land`/`cash`(+`term_loan`); `marketValueCents` written from `revaluedLandQuoteCents` | — | `land.parcels` entry | response `priceCents`, `closingCostsCents`, `totalCents`, `quoteSource` | `land` debit total, `cash` credit down payment | `leases.ts:931-1203` | source-verified |
| Soil class source | — | — | — | `soilTextureForClass` maps `C*` → `clay_loam` | — | `field.soilClass` from `parcel.soil_class` | get_field_status returns `soilClass` | — | `leases.ts#soilTextureForClass`, `land-auctions.ts#soilTextureForClass` | source-verified |

## Source findings

- `parseParcelCatalog` validates the catalog with TypeBox and rejects duplicate ids, a missing starting lease, non-40-acre starting lease, and any parcel with neither rent nor purchase price. `hill_quarter_160` (id unique, 160 ac, class `C`, price 340,000¢/ac, rent `null`) loads cleanly under that contract.
- Both acquisition paths materialize the parcel's identity from the catalog (`acres`, `soil_class`) and neither accepts a caller-supplied soil class or price.
- `get_field_status` exposes the low `soilClass` (`"C"`) and the field state, but the **erosion exposure is not yet populated** for a freshly bought parcel: `field.erosionLossKgHa` is `null` until the field is "managed" (crop stand, residue, or a previous erosion value). See F5 and stage 5.
- `get_land_auctions` returns the low soil class via `soilClass` from the parcel row; the parcel's `features: []` produces no `parcelFeatures`/erosion flag (see F7).

## Stage verdict

**Partially functional** — identity, loading, price/soil derivation and read surfaces pass; erosion exposure is not disclosed for a fresh unmanaged C quarter, and there is no catalog feature flag representing erodibility.

