# hill_quarter_160 entity-readiness audit

- **Entity:** `hill_quarter_160` parcel - 160 ac, soil class C, no features, 340,000¢/ac purchase price (`src/farmbench/catalog/data/parcels.json`)
- **Prompt:** `prompts/plan-prompt/land-03-hill-quarter-160.md`
- **Target:** `prompt_results/entity-readiness/land/hill-quarter-160/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** Identity, acquisition, lease, soil/erosion/runoff, history, zones, drainage, auction, observation and lien-guarded sale exist. The main gaps are the auction rent/reserve split and the documented-but-advisory helper quotes; the C soil class is priced through texture, the soil-class multiplier (0.82 rent, yield multiplier) and NAV write-downs.
- **Economic result:** Not established. Purchase 160 × 340,000 = 54,400,000¢ + closing, while the rent-lot engine reserve is 340,000 × 0.032 × 0.82 ≈ 8,922¢/ac at cycle 1 against a published 28,000¢/ac rent. No fixed-seed run.
- **Runtime:** `not re-probed` everywhere.
- **Seed / ruleset / scenario / horizon:** none executed; recorded in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Functional | loads once, C class, 340,000¢/ac |
| 2 | Acquisition and tenure | Functional | buy/sell settle once; no features to lose |
| 3 | Lease terms and renewal | Functional | notice 185, installments, 14-day renegotiation |
| 4 | Soil state and quality | Functional | C-class texture and NAV write-down |
| 5 | Field condition and trafficability | Functional | slope/cover/runoff authorities live |
| 6 | Crop history and rotation memory | Functional | four-season history |
| 7 | Spatial zones and per-zone truth | Functional | zones materialise |
| 8 | Drainage and water interaction | Functional | tile install/repair |
| 9 | Auction and neighbour competition | Partially functional | rent vs reserve authority split |
| 10 | Observation and alerts | Functional | C class and erosion context shown |
| 11 | Sale, capital gain and lien | Partially functional | lien guard; bounded revaluation |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

1. **HQ-01 (Medium)** - The rent lot publishes 28,000¢/ac while the bid gate for this priced parcel is the ~8,922¢/ac engine reserve (C multiplier 0.82) - a 3.1× gap. `src/farmbench/tools/registry/land-auctions.ts`; `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
2. **HQ-02 (Low)** - The C-class penalty is spread across texture, `SOIL_CLASS_YIELD_MULT`, rent multiplier and NAV write-downs; there is no single published "C ground" explanation, so an agent must infer it from several fields. `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`; `src/farmbench/tools/registry/observability.ts`.
3. **HQ-03 (Low)** - Documented dead helpers have advisory callers. `src/farmbench/tools/registry/leases.ts`; `src/farmbench/tools/registry/observability.ts`.
4. **HQ-04 (Low)** - Private constants cited as public; `LEASE_AUCTION_PRICING` is the authority. `src/farmbench/engine/lease-engine.ts`.

See `findings-and-fixes.md` and `verification.md`.
