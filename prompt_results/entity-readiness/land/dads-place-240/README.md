# dads_place_240 entity-readiness audit

- **Entity:** `dads_place_240` parcel - 240 ac, soil class B+, no features, purchase price 790,000¢/ac, no rent (`src/farmbench/catalog/data/parcels.json:63-71`); sale lot `auction_dads_place_sale` reserve 189,600,000¢, days 120-135 (`src/farmbench/catalog/data/land-auctions/auctions.json:65-74`).
- **Prompt:** `prompts/plan-prompt/land-06-dads-place-240.md`
- **Target:** `prompt_results/entity-readiness/land/dads-place-240/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider. Every runtime behaviour is **not re-probed**.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** identity, lease, soil/history/zones, tile drainage, neighbour competition, observation and the lien-guarded sale all exist and are source-wired. Gaps are the stale mortgage obligation against capitalized interest, the B+ class not reaching the soil profile or the NAV soil-quality adjustment, sale-lot auction unit labels, and in-season ownership affordability.
- **Economic result:** Not established. With opening cash 10,000,000¢ + operating line 5,000,000¢, the sale lot's cash requirement at reserve is 193,392,000¢ (bid 189,600,000 + 2% closing) and the `buy_land` mortgage route needs a 38,678,400¢ minimum down payment. Leasing the parcel through `create_lease` at the catalog-derived 25,529¢/ac (6,126,960¢/yr) is reachable. No fixed-seed run was executed, so profitability is not claimed.
- **Seed / ruleset / scenario / horizon:** none executed; intended record in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Functional | loads once, B+, 790,000¢/ac, sale lot publishes soil and reserve |
| 2 | Acquisition and tenure | Partially functional | tenure flip, mortgage, LTV floor; in-season ownership cost (DP-01) |
| 3 | Lease terms and renewal | Functional | notice 185, installments [1,215], missed-notice uplift, 14-day renegotiation expiry |
| 4 | Soil state and quality | Partially functional | 8,000¢/ac NAV adjustment live; B+ not reflected in profile or NAV factor (DP-02) |
| 5 | Field condition and trafficability | Functional | trafficability, water stress, runoff, erosion, microclimate |
| 6 | Crop history and rotation memory | Functional | 4-season bound, penalty floor 0.7, legume credit |
| 7 | Spatial zones and per-zone truth | Functional | 1-6 zones, atomic commit, zone NAV, zone alerts |
| 8 | Drainage and water interaction | Functional | install 95,000¢/ac, blowout/repair, Night effects, outlet control |
| 9 | Auction and neighbour competition | Partially functional | deterministic neighbours; unit labels (DP-04), reserve readout (DP-05) |
| 10 | Observation and alerts | Functional | field status, auction readout, near-term deadlines, zone alerts |
| 11 | Sale, capital gain and lien | Functional | lien guard, net cash, bounded revaluation, single sale |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime; invariants only source-read |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 3 |
| Low | 3 |

1. **DP-01 (Medium)** - In-season ownership is economically out of reach: the all-cash sale lot needs 193,392,000¢ and the mortgage route a 38,678,400¢ down payment against 15,000,000¢ opening liquidity. `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (cash gate), `src/farmbench/engine/parcel-transfers.ts#parcelMinimumDownPaymentCents`, `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`.
2. **DP-02 (Medium)** - B+ is not reflected in the acquired field's soil profile (`soilTextureForClass` maps B+ and B to `loam`) or in the NAV soil-quality factor, so a fresh dads field books about -847,000¢ of quality write-down. `src/farmbench/tools/registry/leases.ts#soilTextureForClass`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
3. **DP-03 (High)** - The parcel's `mortgageBalanceCents` is a one-time copy of principal; capitalized interest grows only the term-loan twin, which NAV deliberately excludes, so liabilities are understated. `src/farmbench/tools/registry/leases.ts` (~964), `src/farmbench/engine/finance.ts#accrueTermLoanInterest`, `src/farmbench/engine/scoring.ts#computeNav` (~861-865, ~1582-1585).
4. **DP-04 (Medium)** - Sale-lot auction responses publish total cents under `*CentsPerAcre` names. `src/farmbench/engine/lease-engine.ts#settleLeaseAuction`, `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (~437-443).
5. **DP-05 (Low)** - The dads sale lot publishes a rent-based `engineReserveCentsPerAcre` (~25,529¢) about 31x below the real 790,000¢/ac gate without an advisory marker. `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` (~182-260).
6. **DP-06 (Low)** - `parcelCostBasisCents` prefers catalog list price over the recorded purchase basis, so a discounted auction win later reports no gain. `src/farmbench/engine/parcel-transfers.ts#parcelCostBasisCents`, `src/farmbench/tools/registry/leases.ts#sell_land` (~1146-1172).
7. **DP-07 (Low)** - `plantingRotationQuality`/`withPlantingHistoryQuality` have test-only callers; the live path is `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor`. `src/farmbench/engine/field-history.ts` (660-701), `src/farmbench/engine/agronomy.ts` (1992-2005).

See `findings-and-fixes.md` and `verification.md`.
