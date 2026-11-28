# FarmBench individual-entity audit — `home_place_40 (Home place 40)`

**Entity under audit.** home_place_40 (Home place 40). Narrow scope; other systems in scope only where a direct dependency exists.

**Bottom line (source-verified).** Parcel identity, tenure settlement, lease timing/renewal, soil/trafficability, rotation memory, zones, drainage, auction reserve, observation, lien-guarded sale and invariant coverage are source-live. Residuals: a stale 'advisory-only' scope note (helpers are live), module-private constants cited as public, and no parcel-attributable profit.

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, opening canonical, horizon 365 days / one crop year; second-season comparison analytic only. No claim that seed 1 or a scripted reference proves the entity.
- Source-first: current `src/` read directly; no `plans/`/`deferred/`, no `bun test`, check chain or live provider.
- Labels: **source-verified** (current `src/`), **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports, never proof).
- No runtime success claimed; source-only can establish a defect or impossibility, not dispatcher success.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: source-supported.**
- **Economic results: not verifiable (source-only).**

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| Identity, catalog and discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | `home_place_40` loads from `parcels.json` with 40 acres, soil class B, features home_yard/shed/hopper, starting lease, n… |
| Acquisition and tenure | [stage-02-acquisition-and-tenure.md](stage-02-acquisition-and-tenure.md) | `buy_land`/`sell_land` use state-derived `parcelClosingCostsCents` (2%, parcel-transfers.ts:13,69), `parcelCostBasisCent… |
| Lease terms and renewal | [stage-03-lease-terms-and-renewal.md](stage-03-lease-terms-and-renewal.md) | `createLeaseAgreement`, `LEASE_NOTICE_DAY=185` (lease-engine.ts:27), `LEASE_INSTALLMENT_DAYS=[1,215]` (:30), `leaseRentD… |
| Soil state and quality | [stage-04-soil-state-and-quality.md](stage-04-soil-state-and-quality.md) | `createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES`, `fieldCapacityMmForTexture`/`wiltingPointMmForTexture`, `phQua… |
| Field condition and trafficability | [stage-05-field-condition-and-trafficability.md](stage-05-field-condition-and-trafficability.md) | Best dry/trafficable; worst waterlogged above `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` |
| Crop history and rotation memory | [stage-06-crop-history-and-rotation-memory.md](stage-06-crop-history-and-rotation-memory.md) | `withFieldHistory` (last 4 seasons), `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance` (0.12·gap inte… |
| Spatial zones and per-zone truth | [stage-07-spatial-zones-and-per-zone-truth.md](stage-07-spatial-zones-and-per-zone-truth.md) | `assertFieldZones`, `FIELD_ZONES_MIN=1`/`MAX=6`, `ZONE_YIELD_POTENTIAL_MIN=0`/`MAX=200`, `ZONE_ACRES_TOLERANCE=0.01`, `b… |
| Drainage and water interaction | [stage-08-drainage-and-water-interaction.md](stage-08-drainage-and-water-interaction.md) | `installTile`/`DEFAULT_TILE_SYSTEM` (15 m, 1.1 m, 12 mm/day, 95,000¢/acre), `tileDrainageForSoilWater`, `drainedWaterlog… |
| Auction and neighbour competition | [stage-09-auction-and-neighbour-competition.md](stage-09-auction-and-neighbour-competition.md) | `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `SOIL_RENT_MULTIPLIER` (A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0… |
| Observation and alerts | [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) | `get_field_status`, `get_land_auctions`, `buildObservation`, `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS`, lease-no… |
| Sale, capital gain and lien | [stage-11-sale-capital-gain-and-lien.md](stage-11-sale-capital-gain-and-lien.md) | `sell_land` honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE` (lender.ts:655,674), `parcelSaleNetCashCents`, `parcelC… |
| Profit, invariants and repeatability | [stage-12-profit-invariants-and-repeatability.md](stage-12-profit-invariants-and-repeatability.md) | Soil, history, zone and tenure persist across ticks/years with `assertStateInvariants` holding; parcel-attributable prof… |

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression pairs, resolved items.
- [verification.md](verification.md) — symbol/live-caller table, evidence classes, non-claims.
