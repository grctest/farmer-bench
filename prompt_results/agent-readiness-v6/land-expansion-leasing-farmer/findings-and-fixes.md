# Findings and fixes - land-and-capital expansion farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; findings source-verified.

Counts: Critical 0, High 0, Medium 1, Low 1.

## LAND-01 (Low) - Rent renegotiation is registered twice

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/community.ts#negotiate_lease` (order 89, domain community) and `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation` (order 108, domain leases); both append to `state.landAuctions.renegotiations` and use ids `RENEG-COMMUNITY-<year>-<day>-<n>` versus `RENEG-<year>-<day>-<n>`.
- Why: two public entry points write the same queue with different pricing (standing-only discount versus commodity cycle + caller proposal), and `decide_rent_renegotiation` cannot tell which priced the request except by inspecting `proposedRentCents`. An agent can pick whichever yields the better rent, doubling the surface without a second decision.
- Fix: keep one tool (or make `negotiate_lease` delegate to the `request_rent_renegotiation` handler) and one id authority; publish a single pricing rule.
- Positive regression: one renegotiation tool appears in the registry and one request id is produced per attempt.
- Negative regression: the remaining tool still records a pending request that `decide_rent_renegotiation` prices.

## LAND-02 (Medium) - Renegotiation is self-approved with a caller-shaped accepted rent

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation` (caller `proposedRentCents`) and `#decide_rent_renegotiation`; `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState` (lines 1950-1960) and `#renegotiateLeaseRent` (lines 1024-1071).
- Why: there is no independent landlord actor. The agent requests a rent and then invokes the accept decision itself. On accept, the engine prices `newAnnualRentCents` from the request's proposed rent, bounded only to `[0.9, 1.1] x fairAnnualRentCents`; proposing the floor and accepting always yields the maximum 10% cut and +1 landlord standing. The caller therefore shapes the accepted rent inside a band and is the sole authority for acceptance.
- Fix: make the landlord's decision state-derived (seeded acceptance from standing/cycle, or a Night sweep) rather than an agent-invoked accept, and price the accepted rent inside `decideRentRenegotiationForState` from the agreement and market rather than from `request.proposedRentCents`.
- Positive regression: a request at the floor is refused on a high commodity cycle or poor standing, and acceptance can never settle below the engine fair band.
- Negative regression: on a low cycle with good standing, an accepted renegotiation lowers rent and both installments and the parcel rent move once.

## Prior F11 items

- Lease structure/rent/notice/termination and the fixed finance Night order are present and not re-reported.
- F11-01 is re-derived as LAND-01.
