# irrigated_120 entity-readiness audit

- **Entity:** `irrigated_120` parcel - 120 ac, soil class A+, feature `irrigation_pivot`, 680,000¢/ac purchase price (`src/farmbench/catalog/data/parcels.json`)
- **Prompt:** `prompts/plan-prompt/land-04-irrigated-120.md`
- **Target:** `prompt_results/entity-readiness/land/irrigated-120/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** Identity, acquisition, lease, A+ soil, history, zones, drainage, auction, observation and lien-guarded sale exist, and `parcelSupportsIrrigation` is live. The significant gap: a field acquired through `buy_land`/auction does not carry `irrigation_pivot`, and field-side water consumers (winterisation, service readout, irrigation completion) read field features rather than the catalog, so the parcel's defining capability can be invisible after purchase.
- **Economic result:** Not established. Purchase 120 × 680,000 = 81,600,000¢ + 2% closing; the rent-lot engine reserve is 680,000 × 0.032 × 1.12 ≈ 24,371¢/ac at cycle 1 against a published 28,000¢/ac rent. Irrigation adds revenue only if the pivot machine and water right are actually usable. No fixed-seed run.
- **Runtime:** `not re-probed` everywhere.
- **Seed / ruleset / scenario / horizon:** none executed; recorded in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Functional | loads once, A+, pivot, 680,000¢/ac |
| 2 | Acquisition and tenure | Partially functional | settles once; pivot feature not carried to the field |
| 3 | Lease terms and renewal | Functional | notice 185, installments, 14-day renegotiation |
| 4 | Soil state and quality | Functional | A+ soil, 8,000¢/ac NAV basis |
| 5 | Field condition and trafficability | Functional | trafficability, setbacks, microclimate |
| 6 | Crop history and rotation memory | Functional | four-season history |
| 7 | Spatial zones and per-zone truth | Functional | zones materialise |
| 8 | Drainage and water interaction | Partially functional | tile works; pivot water identity depends on field features |
| 9 | Auction and neighbour competition | Partially functional | rent vs reserve split (smaller here) |
| 10 | Observation and alerts | Functional | status falls back to catalog for pivot display |
| 11 | Sale, capital gain and lien | Partially functional | lien guard; bounded revaluation |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 3 |

1. **IR-01 (High)** - Acquired fields lack `parcelFeatures`, so `irrigation_pivot` is absent from the field record and field-side water consumers treat the A+ pivot parcel as featureless. `src/farmbench/tools/registry/leases.ts#buy_land`; `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`; consumers `src/farmbench/engine/water-operations.ts` (~651), `src/farmbench/engine/observe-alerts.ts` (~3336), `src/farmbench/engine/water-rights.ts` (~1708).
2. **IR-02 (Medium)** - The rent lot publishes 28,000¢/ac while the bid gate is the ~24,371¢/ac engine reserve (A+ 1.12) at cycle 1; the gap widens at cycle 0.6 (14,623) and narrows at 1.4 (34,120). `src/farmbench/tools/registry/land-auctions.ts`; `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
3. **IR-03 (Low)** - The pivot *feature* grants the water right but the pivot *machine* (equipment `irrigation_pivot`) and its install/configure steps are still required; the guide should state both. `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation`; `src/farmbench/engine/machinery-system.ts` (~1882).
4. **IR-04 (Low)** - Documented dead helpers have advisory callers. `src/farmbench/tools/registry/leases.ts`; `src/farmbench/tools/registry/observability.ts`.
5. **IR-05 (Low)** - Private constants cited as public. `src/farmbench/engine/lease-engine.ts`.

See `findings-and-fixes.md` and `verification.md`.
