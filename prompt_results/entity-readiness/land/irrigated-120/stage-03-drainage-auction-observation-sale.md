# Stage group 8–11: drainage/water, auction, observation/alerts, sale/lien

Entity `irrigated_120`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `install_tile`, `repair_tile` tools registered | `src/farmbench/tools/registry/field-work.ts:1357`; `infrastructure.ts:969` | source-verified |
| Exposed | Tile defaults: 15 m, 1.1 m, 12 mm/day, 95,000¢/acre | `src/farmbench/engine/tile-drainage.ts:70` (`DEFAULT_TILE_SYSTEM`) | source-verified |
| Executed | Tile install cost and state mutation | `src/farmbench/engine/tile-drainage.ts:143-170`; `field-work.ts:1414` | source-verified |
| Executed | Drainage consumes tile water | `tile-drainage.ts:229` via `agronomy-field-weather.ts` | source-verified |
| Executed | Blowout risk + apply/repair | `tile-drainage.ts:465,572,591`; `agronomy-field-weather.ts`, `crop-interventions.ts` | source-verified |
| Executed | Night drainage effects run | `tile-drainage.ts:748` via `automation.ts:runNightAutomations` | source-verified |
| Executed | Blocked outlet via `manage_water_ops` | `tile-drainage.ts:171` via `tools/registry/water-operations.ts` | source-verified |
| Exposed | `bid_on_land_auction`, `get_land_auctions`, rent renegotiation | `src/farmbench/tools/registry/land-auctions.ts:123,236,602,708` | source-verified |
| Effective | Reserve = price×capRate×soil×cycle, soil multiplier A+ 1.12 | `src/farmbench/engine/lease-engine.ts:769-791`, `:721-727` | source-verified |
| Effective | Neighbour bids derive from reserve + standing/distance | `src/farmbench/engine/lease-engine.ts:820-846` | source-verified |
| Observable | `get_land_auctions` publishes soilClass + parcelFeatures (pivot) | `src/farmbench/tools/registry/land-auctions.ts:184-200` | source-verified |
| Observable | Lease deadline alerts | `src/farmbench/engine/observe-alerts.ts` lease notice paths | source-verified |
| Executed | `sell_land` lien guard returns `SALE_REQUIRES_LIEN_RELEASE` + `release_lien` | `src/farmbench/tools/registry/leases.ts:1008-1022`; `engine/lender.ts:815` | source-verified |
| Executed | Sale removes parcel+field, posts once, credits net cash | `leases.ts:1122-1166` | source-verified |
| Settled | Capital gain floored at 0; basis includes purchase closing | `parcel-transfers.ts:94-136` | source-verified |
| Settled | Mortgaged parcel sale drops liability without payoff | see IRR-F01 (`leases.ts:904` only writer; `:1161-1166`) | source-verified |

## Trace

- Drainage: `installTile` (`tile-drainage.ts:161`) ← `install_tile`
  (`field-work.ts:1414`); water drained by `tileDrainageForSoilWater` at
  `agronomy-field-weather.ts`; blowouts seeded from run seed
  (`tileBlowoutProbability`) and applied on weather; Night path
  `drainageNightEffects` in `automation.ts`.
- Auction: `get_land_auctions` quotes `engineReserveCentsPerAcre`
  (`land-auctions.ts:176-215`); `bid_on_land_auction` settles through
  `settleLeaseAuction` (`lease-engine.ts:887`). Caller cannot forge a
  below-reserve rent because the reserve is engine-derived.
- Observation: feature array published by both status tools; `MAX_OBSERVED_NOTICES`
  and `NEAR_TERM_DEADLINE_DAYS` bound notices in `observe-alerts.ts`.
- Sale: `lienSaleGuard` → quote (`parcelSaleQuoteCents`) → revaluation →
  gain → net cash → ledger; parcel/field removed from state.

## Stage verdicts

- **8 Drainage/water: functional (source).** Install, drain, blowout, repair,
  outlet and Night effects all have live callers.
- **9 Auction: functional (source).** Shared reserve math; soil class
  multipliers are private constants (IRR-F04).
- **10 Observation/alerts: functional (source).** Pivot feature and soil class
  are disclosed.
- **11 Sale/lien: executed, but not economically durable.** Lien guard and
  single posting work; the mortgage-liability escape is IRR-F01.
