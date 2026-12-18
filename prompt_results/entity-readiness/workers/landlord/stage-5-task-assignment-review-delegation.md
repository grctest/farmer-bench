# Stage 5 — Task assignment, review and delegation (lease-binding authority)

**Verdict: Partial (Medium LL-09, LL-06).** `ORG_OWNER_ID` governs `create_lease`, `settle_negotiated_lease` and both rent-renegotiation tools, and a rejected/expired request rolls back before any rent or standing change. Two lease-binding paths skip the owner gate, and the negotiated-lease outlet lacks the expiry guard that the sales outlet has.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `request_rent_renegotiation` / `decide_rent_renegotiation` (`land-auctions.ts:672-861`), `create_lease`/`settle_negotiated_lease` (`leases.ts:376-678`), `reopen_negotiation` (`leases.ts:679`). |
| Reachable | Pass | Owner-only gate uses `hasLeaseBindingAuthority(managerId ?? ORG_OWNER_ID)` (`registry-types.ts:24-28`); omission defaults to owner. |
| Executed | Partial | `create_lease` validates parcel, landlord, structure and identity conflict before writing; `settle_negotiated_lease` validates session/accepted/subject but not expiry (LL-06); `lease_pasture` and `bid_on_land_auction` skip the authority gate (LL-09). |
| Effective | Pass | Acceptance applies new rent to both installments and the parcel once; refusal leaves rent unchanged; standing +1/-2 keyed to the resolved lessor. |
| Observable and recoverable | Pass | `UNAUTHORIZED_BINDING` with `enablingTool:'assign_report'`; `NOT_ACCEPTABLE`, `EXPIRED`, `ALREADY_DECIDED`, `LEASE_UNAVAILABLE` codes; `enablingTool` on renegotiation errors. |
| Settled and durable | Pass | Request status persisted with decision day/year; rent change persisted via `withLeaseAnnualRent`; no cash movement on rejection. |
| Repeatable and economical | Partial | Guard paths fail safely on the gated tools; ungated grazing/auction paths and the expiry gap remain. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `ORG_OWNER_ID` governs binding | `delegation.ts:30`; `registry-types.ts:24-28`; calls in `leases.ts:388-401, 540-553` and `land-auctions.ts:683-696, 789-802` | source-verified |
| Validates counterparty/current lease/proposed terms | `request_rent_renegotiation` checks lease existence, termination and proposed rent (`land-auctions.ts:697-735`); `decide_rent_renegotiation` re-prices via `renegotiateLeaseRent` with standing and cycle (`lease-engine.ts:1945-1957`) | source-verified |
| Rejected offer rolls back | `decideRentRenegotiationForState` returns original `state` for `UNKNOWN_REQUEST`, `ALREADY_DECIDED`, `NOT_ACCEPTABLE`, `LEASE_UNAVAILABLE` (`lease-engine.ts:1911-1957`); out-of-band `settle_negotiated_lease` uses session subject only (`leases.ts:584-599`) | source-verified |
| Alias normalization | `normalizeToolArgKeys` (`registry-types.ts`) mirrors snake_case; `reopen_negotiation` schema accepts `sessionId`/`session_id`; `decide_rent_renegotiation` accepts `requestId`/`id`, `decision`/`answer` | source-verified |
| No caller rent override | `create_lease` ignores `annualRentCentsPerAcre` and echoes it (`leases.ts:520-523`); renegotiation clamps to fair ±10% (`lease-engine.ts:1038-1058`) | source-verified |
| **Owner gate missing on grazing/auction** | `lease_pasture` and `bid_on_land_auction` have no `hasLeaseBindingAuthority` call | source-verified |
| **Negotiated lease lacks expiry guard** | `settle_negotiated_lease` vs `settle_negotiated_sale` (`advanced-systems.ts:626-650`) | source-verified |

## Complete trace

- **Public tool/action and schema:** `create_lease` (`parcelId`, `landlordId`, `structure`, `managerId`), `settle_negotiated_lease` (`sessionId`, `leaseId`, `managerId`), `request_rent_renegotiation` (`leaseId`, `proposedRentCents`, `managerId`), `decide_rent_renegotiation` (`requestId`, `decision`, `managerId`), `lease_pasture`, `bid_on_land_auction`.
- **Registration/availability predicate:** leases domain entries orders 28, 28.5, 28.6, 29.3; `landAuctionsToolEntries` orders 107, 108, 108.5; all `M/A/E`.
- **Handler:** authority gate → identity conflict → `createLeaseAgreement` / request record; decision paths delegate to engine authorities.
- **Engine mutation:** `state.leases.agreements`, `state.land.parcels`, `state.fields`, `state.landAuctions.renegotiations`, `state.reputation`.
- **Scheduler/Night caller:** `expireRentRenegotiationsForState` (`obligations-night.ts:401`), Night rent sweep reads persisted new rent.
- **Persisted state and invariants:** `assertLeaseRentObligations` ensures installments still sum to `annualRentCents`; unique lease/parcel/field checks.
- **Observation/alert:** `get_land_auctions` renegotiations, `get_lease_status`, notices with stable ids.
- **Ledger/NAV settlement:** future installments use the updated rent; no posting at decision time.
- **Exact source symbols:** `hasLeaseBindingAuthority`, `ORG_OWNER_ID`, `leaseIdentityConflict`, `decideRentRenegotiationForState`, `withLeaseAnnualRent`.

## Open findings

LL-09 (Medium), LL-06 (Medium), LL-12 (Low, cross-ref).

Runtime behavior was not re-probed; guard-path conclusions are source-verified.
