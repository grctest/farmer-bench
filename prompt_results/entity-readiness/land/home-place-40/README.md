# home_place_40 entity-readiness audit

- **Entity:** `home_place_40` parcel - 40 ac, soil class B, features `home_yard`/`shed`/`hopper`, starting lease at 22,500¢/ac, no purchase price (`src/farmbench/catalog/data/parcels.json`)
- **Prompt:** `prompts/plan-prompt/land-01-home-place-40.md`
- **Target:** `prompt_results/entity-readiness/land/home-place-40/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** Identity, the starting lease, soil/history/zones, tile drainage, auction competition, observation and the lien-guarded sale path all exist. Remaining gaps: the buyout quote for this parcel is the *catalog minimum* purchase price of another parcel, and the auction row publishes a rent that is not always the bid gate.
- **Economic result:** Not established. Annual rent 40 × 22,500 = 900,000¢ against a buyout priced at 40 × 180,000 = 7,200,000¢ (from the cheapest catalog parcel) is a 12.5% rent-to-price ratio - far above the 3.2% cap-rate basis the auction engine uses - so the buyout is source-arithmetically overpriced relative to the lease. No fixed-seed run.
- **Runtime:** `not re-probed` everywhere.
- **Seed / ruleset / scenario / horizon:** none executed; recorded in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Functional | loads once, B class, rent 22,500, features shown |
| 2 | Acquisition and tenure | Partially functional | tenure flips, mortgage path, but buyout quote is the catalog minimum |
| 3 | Lease terms and renewal | Functional | notice 185, installments [1,215], renegotiation 14-day expiry live |
| 4 | Soil state and quality | Functional | 8,000¢/ac NAV adjustment with clamp |
| 5 | Field condition and trafficability | Functional | trafficability + home-yard setbacks 45/25 m |
| 6 | Crop history and rotation memory | Functional | last 4 seasons, rotation acceptance |
| 7 | Spatial zones and per-zone truth | Functional | zones on every opening field under realism_v1 |
| 8 | Drainage and water interaction | Functional | B ground can be tiled at 95,000¢/ac |
| 9 | Auction and neighbour competition | Partially functional | deterministic neighbours; rent vs reserve authority split |
| 10 | Observation and alerts | Functional | parcel features in field status; notice alerts |
| 11 | Sale, capital gain and lien | Partially functional | lien guard + bounded revaluation; leased parcel not sellable |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

1. **HP-01 (Medium)** - The starting-lease buyout is priced from the minimum purchase price across the whole catalog (180,000¢/ac), not from this parcel's value or rent capitalization. `src/farmbench/tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents`, `#buy_land` (`quoteSource: 'catalog_minimum_published_price'`).
2. **HP-02 (Medium)** - For parcels that have both a rent lot and a purchase price the auction response can publish `rentCentsPerAcre` while the bid gate uses the soil/cycle reserve; here the rent lot's 28,000¢/ac differs from the current lease's 22,500¢/ac with no explanation of which is authoritative. `src/farmbench/tools/registry/land-auctions.ts` (`engineReserveCentsPerAcre`, rent reserve branch), `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
3. **HP-03 (Low)** - Helpers documented as having no live caller (`cropShareSettlementCents`, `leaseEarlyTerminationCents`, `leaseImprovementCompensationCents`, `drainageAssessmentCents`, `practicePremiumCentsPerAcre`, `seedProductionContractCents`) do have advisory/quote callers. `src/farmbench/tools/registry/leases.ts` (~1861, ~2103, ~2117); `src/farmbench/tools/registry/observability.ts` (~622-630).
4. **HP-04 (Low)** - `SOIL_RENT_MULTIPLIER`, `AUCTION_CAP_RATE` and `COMMODITY_CYCLE_MIN/MAX` are private locals; the public authority is `LEASE_AUCTION_PRICING`. `src/farmbench/engine/lease-engine.ts` (lines 745-749, 732).
5. **HP-05 (Low)** - The opening field carries `parcelFeatures` but fields created later by `buy_land`/auction do not; for this parcel the buyout keeps the opening field, so it is only a risk if the lease is lost and re-acquired. `src/farmbench/engine/scenario.ts` (~709); `src/farmbench/tools/registry/leases.ts#buy_land`; `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`.

See `findings-and-fixes.md` and `verification.md`.
