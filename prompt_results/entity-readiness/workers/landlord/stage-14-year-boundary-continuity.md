# Stage 14 - Year-boundary lease continuity

Stage verdict: **Fully functional** technically.

Lease, standing and crop-share obligations carry across the boundary, duplicates are rejected by the invariant, and the next negotiation starts from persisted standing.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Lease persists | `leases.agreements` is part of the core state; stamps are absolute-day aware (lease-engine.ts:379-420). |
| Standing persists | `state.reputation.counterparties[landlordReputationKey]`; no annual reset writer exists. |
| Crop-share obligation | Scheduled `crop_share_settlement` items carry `dueYearIndex` and stale-year guards (lease-engine.ts:1166-1200).
| Duplicate lease rejected | `leaseIdentityConflict` plus the land invariant on parcels. |
| Unpaid rent cannot vanish | Installment keys and `remainingContractedLeaseRentCents` reserve the obligation; NAV includes it. |
| Next-season negotiation | `open_negotiation` reads `landlordReputationKey` from persisted state (advanced-systems.ts:430-445). |

## Findings

None.
