# Stage 5 — Task assignment, review and delegation

## Scope

Rent-renegotiation validates the counterparty, current lease and proposed terms before mutating;
`ORG_OWNER_ID` governs who may bind the farm to a lease; rejected offers roll back without changing
cash, NAV or the lease; alias keys normalise; no caller-supplied rent overrides the negotiated value.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | `request_rent_renegotiation` (order 108), `decide_rent_renegotiation` (108.5), `negotiate_lease` (89), `create_lease` (28), `settle_negotiated_lease` (28.5) registered | source-verified | pass |
| Exposed — schema | `decide_rent_renegotiation` has **no** per-tool schema table and no hand-written schema; `requestId`/`decision` are not advertised | source-verified | **fail (LL-C1)** |
| Reachable — validation | `request_rent_renegotiation` validates `leaseId` exists and is not terminated (`UNKNOWN_LEASE`, `LEASE_TERMINATED`) | source-verified | pass |
| Reachable — dispatch | `decide_rent_renegotiation` is rejected by the closed validation schema for any call carrying `decision` | source-verified | **fail (LL-C1)** |
| Executed | `decideRentRenegotiationForState` re-prices from `renegotiateLeaseRent`: floor 0.9×fair, cap 1.1×fair; `NOT_ACCEPTABLE` below floor; `ABOVE_FAIR` clamps to max | source-verified | pass |
| Executed — binding authority | `hasLeaseBindingAuthority` (`tools/registry-types.ts:24`, `managerId ?? ORG_OWNER_ID`) gates `create_lease`, `settle_negotiated_lease`, `negotiate_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation` | source-verified | pass |
| Executed — binding authority gaps | `lease_pasture`, `give_lease_notice`, `terminate_lease`, `enroll_crp` do **not** call it | source-verified | **fail (LL-M2)** |
| Executed — rollback | rejection paths return the original `state` object unchanged (no cash, no lease mutation) | source-verified | pass |
| Effective — no caller rent override | `create_lease` ignores/echoes `annualRentCentsPerAcre`; `settle_crop_share` ignores/echoes `priceCentsPerUnit`, `landlordSharePct`, `revenueCents` (`ignoredArgs`); renegotiation clamps proposed rent to the band | source-verified | pass |
| Effective — once | `lastRenegotiatedYearIndex` is written but never read; no per-year renegotiation guard | source-verified | **fail (LL-H4)** |
| Observable | `request_rent_renegotiation` returns `quotedOffer`, `landlordScore`, `request`, `enablingTool: 'decide_rent_renegotiation'` | source-verified | pass (enabling tool broken) |
| Settled | Accepted renegotiation updates `agreement.annualRentCents` + installments and `parcel.annualRentCents`; refused changes none | source-verified | pass |
| Repeatable | Failed decisions leave rent unchanged and standing unchanged | source-verified | pass |

## Complete trace

1. `request_rent_renegotiation` (`land-auctions.ts:820`) → `hasLeaseBindingAuthority` → lease
   lookup → `renegotiateLeaseRent` → pending `RentRenegotiationState` written to
   `state.landAuctions.renegotiations` with `decisionDueYearIndex/Day = rentRenegotiationDeadline`.
2. `negotiate_lease` (`community.ts:1731`) → authority → standing-based discount → second pending
   request `RENEG-COMMUNITY-…`.
3. `decide_rent_renegotiation` (`land-auctions.ts:926`) → authority → `decideRentRenegotiationForState`
   → `withLeaseAnnualRent` + `adjustReputation(±)` + `NOTICE-RENEGOTIATION-…`.
4. Night: `leaseRentNight` calls `expireRentRenegotiationsForState` before touching rent;
   `financial-lifecycle` expires and emits `RENT_RENEGOTIATION_EXPIRED`.
5. `assertStateInvariants` after the mutation.

## Findings

- LL-C1 (Critical): the decision tool cannot be dispatched.
- LL-M2: four lease tools lack the owner-binding gate.
- LL-H4: no per-lease-year limit on renegotiation; repeated accept can ratchet rent down.
- LL-M3: the standing write path for the accept/refuse delta uses `landlordReputationKey` (named),
  so it is consistent on that path, but `adjustReputation` itself does not canonicalise.

## Status

**Partially functional** — validation and owner gates are real on the main lease-creation and
renegotiation request paths, but the decision half of the renegotiation loop is unreachable through
the dispatcher, and four other lease tools lack the binding authority check. Evidence:
source-verified.
