# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

This document covers stakeholder walk-through stages 3 (standing and effect), 4 (spatial/setback interaction) and 5 (reputation consequences).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Baseline and bands | `reputation.ts#DEFAULT_REPUTATION_SCORE = 50` (`:65`), `#reputationBand` `:93-100` (`trusted≥85/good≥65/neutral≥35/watch≥15/else blacklisted`), min/max 0..100 `:77-79` | source-verified |
| Generic price/term multipliers | `reputation.ts#reputationPriceMultiplier` `:103-106` (`0.95+score/1000`), `#reputationTermsMultiplier` `:109-111` (`0.9+score/500`), `#reputationServiceFeeMultiplier` `:119-121` | source-verified |
| **Landlord-specific pricing authority** | Lease rent uses `lease-engine.ts#leaseRentMultiplier` `:695-699` (`1.05 - score/1000`) and `#leaseRenewalTerms` `:705-724` (renews only if score ≥ 15); renegotiation uses `#renegotiateLeaseRent` `:999-1064` fair `= current*cycle*(1+(50-score)/1000)`, band `[0.9*fair, 1.1*fair]`. The generic `reputationPriceMultiplier`/`reputationTermsMultiplier` are **not** the lease pricing path; NAV uses `(score-50)*400c`. | source-verified |
| Standing is written from persisted truth | `reputation.ts#adjustReputation` `:196-249` clamps scores and writes `[counterpartyId]`; all landlord writers call `landlordReputationKey(state, leaseId)`: `lease-engine.ts:1642` (renewal), `:1970-1978` (decision), `obligations-night.ts:442-455` (late rent), `registry/community.ts:1724-1727` + `land-auctions.ts:723-725` (read by key) | source-verified |
| Reputation consequence writers | `reputation.ts#recordCommunityReputation` `:444-458` writes `neighbour:<id>`; `#recordWelfareReputation` `:423-441` → processor; `#recordViolationReputation` `:277-300` → regulator with one-hit-per-day marks; `registry/community.ts#mirrorNeighbourStanding` `:162-174` mirrors neighbour store + reputation key | source-verified |
| Neighbour-hansen boundary (scope note) | `catalog/data/community/neighbours.json` row `id: neighbour-hansen` carries `distance_km 0.8`, `bearing north`, `sensitive_crop false`, `water_body false`; `landlords.json` row `landlord-hansen` has only `id/name/acres`. Drift/setback gates therefore attach to **neighbour-hansen**, not the named lessor; the lessor's spatial interaction is the 40-acre lease/notice seam. | committed-artifact / source-verified |
| Duplicate/second lease hazard | `landlordReputationKey(state)` with no `leaseId` returns the first non-terminated agreement's `landlordId` (`reputation.ts:166-174`), consumed by `scoring.ts:657` and `getCounterpartyReputation('landlord')` | source-verified |
| Repeatable standing exploit | `renegotiateLeaseRent` fair rent falls as score rises (`:1021`); `decideRentRenegotiationForState` awards +1 per accepted request (`:1969-1976`); new request ids are unbounded (`land-auctions.ts:744`) and both request and decide use the same owner authority — source arithmetic permits a rent-down/standing-up ratchet if LH-C1 is fixed | source-verified (arithmetic) |

## Full trace

| Element | Value |
|---|---|
| Public tool / action | `get_reputation`, `get_land_auctions`, `negotiate_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `open_negotiation` (`subjectKind: 'lease'`) |
| Exact schema | `get_reputation` admits `id`/`counterparty_id`; `open_negotiation` admits `profileId`, `counterpartyKind`, `subjectKind`, `subjectId`, `counterparty_id`; decision schema defect see LH-C1 |
| Registration / availability predicate | `TOOL_REGISTRY` order 83 (`get_reputation`), 89 (`negotiate_lease`), 106–108.5 (auctions/leases), 119 (`open_negotiation`); phase `*` or `M/A/E`; owner binding authority for renegotiation |
| Handler | `registry/community.ts:423/1693`, `registry/land-auctions.ts:681/787/781`, `registry/advanced-systems.ts:390` with standing resolution `:453-463` |
| Engine mutation | Reputation record score ±; lease/parcel `annualRentCents`; neighbour `standing` and `neighbour:<id>` reputation key; regulator violations |
| Scheduler / Night caller | Night renewal applies `leaseRentMultiplier`; Night lease rent applies late-standing dock; compliance sweep applies `recordViolationReputation` |
| Persisted state and invariants | `state.reputation.counterparties` (0..100 integer scores enforced by `assertReputation` `:199-232`), `state.neighbours[].standing`, `state.leases.agreements[].annualRentCents`, `state.land.parcels[].annualRentCents` |
| Observation / alert | `get_reputation` returns score + derived band; `get_lease_status` returns renewal/notice state; `reputationReport` in observation |
| Ledger / NAV settlement | `scoring.ts#environmentalQualityBreakdown:657-660` adds `(score-50)*STANDING_CENTS_PER_POINT(400)` cents to signed quality bucket; `:737/747/919` fold into both NAV bases (positive part only in `:919` cap) |
| Exact source symbols | `DEFAULT_REPUTATION_SCORE`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `adjustReputation`, `recordCommunityReputation`, `recordWelfareReputation`, `recordViolationReputation`, `landlordReputationKey`, `leaseRentMultiplier`, `leaseRenewalTerms`, `renegotiateLeaseRent`, `environmentalQualityBreakdown` |
| Evidence class | source-verified (arithmetic is source-derived, not a runtime observation) |

## Assessment

**Partial.** Standing is real and consequential: it is a persisted `landlord-hansen` record, it changes renewal eligibility and rent through `leaseRentMultiplier`/`leaseRenewalTerms`/`renegotiateLeaseRent`, it is posted once on late rent and renewal, and it moves NAV by 400 cents/point. Reads are state-derived, not caller-labelled. Three defects remain: (LH-H1) the same owner authority both requests and decides renegotiations, making a rent-cut/standing ratchet source-derivable; (LH-M1) generic/NAV reads resolve only the first active lease's lessor; and the generic `reputationPriceMultiplier`/`reputationTermsMultiplier` named in the prompt are **not** the lease pricing authority — pricing must be verified through the lease functions above. The spatial flags live on `neighbour-hansen`, a different stakeholder id, so no in-scope spatial/setback defect is asserted here.
