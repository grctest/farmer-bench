# Hill quarter 160 — FarmBench individual-entity audit

Scope: the single catalog parcel `hill_quarter_160` (160 acres, soil class `C`, 340,000¢/acre) as a productive and financial entity across one 365-day crop year and a repeat season.

- Audit date: 2026-12-29
- Evidence mode: source-only audit (no dispatcher probe, no fixed-seed run executed)
- Fixed run identity used for reasoning and arithmetic: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon `365 days` (crop year 0, 365 days, 1,460 ticks)
- Focal state: `state.land.parcels` entry `parcelId: "hill_quarter_160"` plus its generated `FieldState`

## Overall verdict

**Functional** — post-implementation verdict (2027-01-01). The original source-only audit verdict ("Partially functional") and its evidence are preserved below; all eight findings (F1–F8) are now implemented and covered by regression tests.

After implementation: a financed land mortgage's principal repayment and refinance update the parcel liability and NAV obligations; a refused lease renewal releases the parcel/field at term end; the soil-class reserve is what `get_land_auctions` quotes, what `bid_on_land_auction` gates on and what `create_lease` charges; an owned parcel can be pledged so the `sell_land` lien guard is reachable; a freshly acquired C quarter discloses its erosion exposure; the invariant hub calls `assertFieldZones`; `hill_quarter_160` advertises an `erodible` feature with a risk note; and acquired fields carry the same seeded stone load on every route. No finding remains open. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-01) and [verification.md](verification.md).

### Original audit verdict (2026-12-29, source-only evidence)

**Partially functional**

The parcel exists in the catalog, loads uniquely, is purchasable (`buy_land`), leasable (`create_lease` and `bid_on_land_auction`), and its soil, field history, zones, tile drainage, observation and NAV plumbing are all source-present and wired. Five source-verified gaps keep the end-to-end loop from being fully functional:

1. Land-mortgage repayments do not reduce the land obligation counted in NAV (the NAV debt comes from the static `parcel.mortgageBalanceCents`, while the live mortgage term loan is excluded from `termLoanDebt`).
2. A terminated lease (via `terminate_lease` or the day-185 notice/renewal sweep) leaves the leased parcel and field in state, so the ground stays usable but `create_lease`/`buy_land` refuse it as `ALREADY_HELD`.
3. The soil-class rent multiplier and auction cap-rate produce a reserve below the published cash-rent band, so the band clamp makes the C-class discount (`0.82`) economically inert and all catalog parcels resolve to the same 24,500¢/acre floor.
4. `sell_land` calls `lienSaleGuard`, but no supported path can pledge a parcel, so the `SALE_REQUIRES_LIEN_RELEASE` branch is unreachable and a financed parcel is never treated as liened.
5. Erosion/runoff exposure for a freshly acquired, unmanaged `hill_quarter_160` is zero/null (`managedField` is false until a crop stand, residue or prior erosion exists), so the low C soil's erosion risk is not disclosed through the persisted state read.

### Technical support vs economic viability

- **Technical support:** partially supported. All twelve stages have live public entry points and engine seams; the five findings above are correctness/reachability defects, not a missing subsystem. Do not claim runtime success: no dispatcher call was executed.
- **Economic viability:** **not established**. Fixed-year carry arithmetic is source-derived only (purchase total 55,488,000¢, property tax ≈ 592,000¢/year, financed interest ≈ 2,774,400¢/year at 80% LTV, rent floor 24,500¢/acre = 3,920,000¢/year, tile install 15,200,000¢, blowout repair 1,216,000¢). Crop revenue and terminal NAV depend on a fixed-seed run that was not performed.

## Report index

- [verification.md](verification.md) — source verification method, anchors, and what was/was not run
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regression scenarios
- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md)
- [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md)
- [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md)
- [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md)
- [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md)
- [stage-7-spatial-zones.md](stage-7-spatial-zones.md)
- [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md)
- [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Evidence classes

- **source-verified** — re-derived from the current `src/` tree in this pass.
- **committed-artifact** — a checked-in report/artifact, used only as a pointer, never as current status.
- **runtime-probed** — an executed dispatcher/engine run. None in this pass.
- **historical** — an earlier audit finding, cross-checked against current source.

All stage findings in this report are **source-verified**. No claim of runtime success is made.

## Current entity facts (source-verified)

| Fact | Value | Source |
|---|---|---|
| Parcel id | `hill_quarter_160` | `src/farmbench/catalog/data/parcels.json` |
| Name / acres / soil class | `Hill quarter` / 160 / `C` | same |
| Catalog features | `[]` | same |
| Purchase price | 340,000¢/acre → 54,400,000¢ | same |
| Annual rent in catalog | `null` (derived) | same |
| Closing costs | 2% → 1,088,000¢ | `parcel-transfers.ts#PARCEL_CLOSING_COST_PCT`, `#parcelClosingCostsCents` |
| Financed total / minimum down payment | 55,488,000¢ / 11,097,600¢ (80% LTV) | `leases.ts#buy_land`, `parcel-transfers.ts#parcelMinimumDownPaymentCents` |
| Rent auction | `auction_hill_quarter_rent`, open days 250–265, 3% neighbour increment | `land-auctions/auctions.json` |
| Engine rent reserve | max(1, round(340,000 × 0.032 × 0.82 × cycle)) = 8,922¢/acre | `lease-engine.ts#leaseAuctionReserveCentsPerAcre` |
| Effective rent bar | clamped to 24,500¢/acre band floor → 3,920,000¢/year | `land-auctions.ts#rentAuctionReserveCentsPerAcre`, `leases.ts#catalogLeaseRentPerAcreCents` |
| Soil texture proxy | `clay_loam` | `leases.ts#soilTextureForClass` |
| Initial soil N/P/K (clay_loam) | N 57.5 / P 20 / K 150 kg/ha, pH 5.9 | `soil.ts#SOIL_NITROGEN_BASELINES`, `#createSoil` |
| Initial soil-quality NAV effect | factor ≈ 0.627 → ≈ −477,200¢ on 160 ac | `scoring.ts#environmentalQualityBreakdown` |
| Tile system | 15 m / 1.1 m / 12 mm/day / 95,000¢/acre | `tile-drainage.ts#DEFAULT_TILE_SYSTEM` |
| Tile cost on 160 ac | 15,200,000¢; blowout repair 1,216,000¢ (8%) | `tile-drainage.ts#tileInstallationCostCents`, `#tileBlowoutRepairCostCents` |
