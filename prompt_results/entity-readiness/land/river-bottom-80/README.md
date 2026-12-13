# river_bottom_80 entity-readiness audit

- **Entity:** `river_bottom_80` parcel - 80 ac, soil class A, feature `flood_risk`, 520,000¢/ac purchase price, no starting lease (`src/farmbench/catalog/data/parcels.json`)
- **Prompt:** `prompts/plan-prompt/land-02-river-bottom-80.md`
- **Target:** `prompt_results/entity-readiness/land/river-bottom-80/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** Identity, acquisition, lease, soil, history, zones, tile drainage, auction, observation and lien-guarded sale exist. The main gaps: a field acquired through `buy_land` or the auction does not carry its `flood_risk` feature, so flood setbacks and water-service readouts silently fall back to generic values; and the rent-lot row can publish a rent that is not the bid gate.
- **Economic result:** Not established. Purchase 80 × 520,000 = 41,600,000¢ + 2% closing, while the rent-lot engine reserve is ~17,805¢/ac (520,000 × 0.032 × 1.07) and the catalog rent is 28,000¢/ac - three different prices for the same ground. No fixed-seed run.
- **Runtime:** `not re-probed` everywhere.
- **Seed / ruleset / scenario / horizon:** none executed; recorded in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Functional | loads once, A class, flood_risk, 520,000¢/ac |
| 2 | Acquisition and tenure | Partially functional | buy/auction settle, but features not carried to the new field |
| 3 | Lease terms and renewal | Functional | notice 185, installments [1,215], 14-day renegotiation |
| 4 | Soil state and quality | Functional | A-class soil and 8,000¢/ac NAV basis |
| 5 | Field condition and trafficability | Partially functional | flood_risk setback 8 m only if the field carries the feature |
| 6 | Crop history and rotation memory | Functional | four-season bounded history |
| 7 | Spatial zones and per-zone truth | Functional | zones materialise on acquired fields |
| 8 | Drainage and water interaction | Functional | tile install/repair against flood-prone water state |
| 9 | Auction and neighbour competition | Partially functional | deterministic bids; rent vs reserve authority split |
| 10 | Observation and alerts | Functional | flood-risk flag shown from the catalog |
| 11 | Sale, capital gain and lien | Partially functional | lien guard; bounded revaluation |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

1. **RB-01 (Medium)** - `flood_risk` is not copied onto fields created by `buy_land`/auction, so `distanceToWaterM` is 60 m instead of 8 m and the field-side flood alert is skipped; only catalog-fallback displays still show it. `src/farmbench/tools/registry/leases.ts#buy_land`; `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`; `src/farmbench/engine/scenario.ts#parcelSetbackDistances`; `src/farmbench/engine/observe-alerts.ts` (~3336).
2. **RB-02 (Medium)** - The rent lot publishes 28,000¢/ac while the bid gate for this priced parcel is the ~17,805¢/ac engine reserve (higher at a high commodity cycle, lower at 0.6). `src/farmbench/tools/registry/land-auctions.ts`; `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
3. **RB-03 (Medium)** - `flood_risk` itself only changes setback distances and an advisory message; no flood-specific waterlogging/yield multiplier is keyed to the feature (flooding is weather-driven). `src/farmbench/engine/scenario.ts#parcelSetbackDistances`; `src/farmbench/tools/registry/observability.ts` (~607-612).
4. **RB-04 (Low)** - Documented dead helpers have advisory callers. `src/farmbench/tools/registry/leases.ts`; `src/farmbench/tools/registry/observability.ts`.
5. **RB-05 (Low)** - Private constants cited as public; `LEASE_AUCTION_PRICING` is the authority. `src/farmbench/engine/lease-engine.ts`.

See `findings-and-fixes.md` and `verification.md`.
