# crp_ready_strip_35 entity-readiness audit

- **Entity:** `crp_ready_strip_35` parcel - 35 ac, soil class C, feature `program_eligible`, 180,000¢/ac purchase price (`src/farmbench/catalog/data/parcels.json`)
- **Prompt:** `prompts/plan-prompt/land-05-crp-ready-strip-35.md`
- **Target:** `prompt_results/entity-readiness/land/crp-ready-strip-35/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** Identity, acquisition (including a dedicated sale auction at exactly the catalog price), lease, C soil, history, zones, drainage, observation and lien-guarded sale exist. CRP enrolment is real and the yearly CRP rental is now a live Night cash posting; FSA eligibility is live through the programs/observation tools. Remaining gaps are display/advisory drift, not missing money paths.
- **Economic result:** Not established. Purchase 35 × 180,000 = 6,300,000¢ + 2% closing; CRP pays the calibrated band midpoint per acre once a year (capped at 5,000,000¢ farm-wide) while the parcel is under CRP cover and no cash crop is planted. A fixed-seed run is required to compare CRP rent against farming the strip. No run performed.
- **Runtime:** `not re-probed` everywhere.
- **Seed / ruleset / scenario / horizon:** none executed; recorded in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Functional | loads once, C, program_eligible, 180,000¢/ac |
| 2 | Acquisition and tenure | Partially functional | sale auction at catalog price; field features not carried |
| 3 | Lease terms and renewal | Functional | notice 185, installments, 14-day renegotiation |
| 4 | Soil state and quality | Functional | C-class soil and 8,000¢/ac NAV basis |
| 5 | Field condition and trafficability | Functional | trafficability, erosion/runoff, microclimate |
| 6 | Crop history and rotation memory | Functional | four-season history |
| 7 | Spatial zones and per-zone truth | Functional | zones materialise |
| 8 | Drainage and water interaction | Functional | tile install/repair |
| 9 | Auction and neighbour competition | Partially functional | sale gate = catalog reserve while engine quote shows rent capitalization |
| 10 | Observation and alerts | Functional | program_eligible shown; CRP deadline alert |
| 11 | Sale, capital gain and lien | Partially functional | lien guard; bounded revaluation |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 4 |

1. **CR-01 (Medium)** - The sale lot displays an `engineReserveCentsPerAcre` of ~8,922¢/ac (rent capitalisation of a C parcel) beside a 180,000¢/ac catalog sale gate; an agent can read the strip as worth 5% of its price. `src/farmbench/tools/registry/land-auctions.ts` (`engineQuote` for sale lots); `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
2. **CR-02 (Low)** - `crpEnrollmentEffects` is called only to fill the `enroll_crp` response; the actual Night settlement (`crpRentalNight`) recomputes rent, breach and unenrolment itself, so the published effects object is advisory, not the settlement authority. `src/farmbench/tools/registry/leases.ts` (~2267); `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`.
3. **CR-03 (Low)** - The prompt's caveat "CRP effects are read-only response data, not a cash settlement" is stale: `crpRentalNight` posts the annual rental to cash/gov_payments on the payment day with a farm-wide cap and breach withholding. `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`; `src/farmbench/engine/finance-system.ts` (~189).
4. **CR-04 (Low)** - Acquired fields do not carry `program_eligible`; CRP still works because programs/CRP read the catalog parcel, but field-side consumers see no features. `src/farmbench/tools/registry/leases.ts#buy_land`; `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`; `src/farmbench/engine/programs.ts` (~278).
5. **CR-05 (Low)** - Documented dead helpers have advisory callers; private auction constants are cited as public. `src/farmbench/tools/registry/leases.ts`; `src/farmbench/tools/registry/observability.ts`; `src/farmbench/engine/lease-engine.ts`.

See `findings-and-fixes.md` and `verification.md`.
