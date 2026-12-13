# Stage 12 - Economics, invariants and repeatability

Stage verdict: **Not verifiable** economically; **Partially functional** technically.

No fixed-seed 365-day lease cycle was run.

## Technical support

| Seam | Invariant |
|---|---|
| Lease identity | `leaseIdentityConflict` refuses duplicate lease id or parcel (lease-engine.ts:186-218), re-checked by the tools (registry/leases.ts:480-490). |
| Rent | Non-negative safe-integer rent, installments that sum exactly (createLeaseAgreement, lease-engine.ts:236-305). |
| Obligations | Persisted installment keys and payables in the finance invariant (`assertStateInvariants`). |
| Standing | Bounded reputation records in the advanced-systems invariant. |
| Ledger / NAV | [[src/farmbench/engine/ledger.ts#postLedgerEntry]] balances; rent obligations and standing in NAV (scoring.ts:691-695, 1571-1604). |
| Durability | Lease, standing, renegotiations and clawback keys stamp year ordinals and persist across the year boundary. |

## Economics (not a run)

Rent is a fixed cash cost per installment (Story County band via `catalogLeaseRentPerAcreCents`); standing shifts it within a bounded multiplier; the clawback is a discrete fine. Crop-share can share revenue but settles on a global 50/50. No reference/scripted profit was used, so relationship profitability is neither confirmed nor refuted.

## Repeatability

A second lease cycle reuses the persisted standing, lease and expiry seams. Source-verified, not run.
