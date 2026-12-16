# Stage 2 - Lease acquisition

Verdict: **Fully functional**.

Goal: `create_lease`, `lease_pasture`, `bid_on_land_auction` work with catalog windows, allowed structures, rent pricing, field materialization, tenure and unique lease ids; `settleLeaseAuction` is a helper, not a tool.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `create_lease` (`src/farmbench/tools/registry/leases.ts:384`), `lease_pasture` (`:1317`), `buy_land` (`:774`), `bid_on_land_auction` (`land-auctions.ts:107`), renegotiation entries 108/108.5 | source-verified |
| Agreement | `createLeaseAgreement` (`src/farmbench/engine/lease-engine.ts`); term `LEASE_TERM_START_DAY`/`LEASE_TERM_END_DAY`/`LEASE_TERM_LENGTH_DAYS` | source-verified |
| Structures | fixed, flex (`flexLeaseRentCents`, `flexLeaseRentWithTriggerCents`), 50/50 crop-share (`cropShareFiftyFiftyCents`), per-acre/per-AUM pasture (`grazingLeaseCents`) | source-verified |
| Identity gate | `leaseIdentityConflict` rejects duplicate lease ids and a second active lease on the same parcel/pasture; `nextLeaseSequenceId` derives ids from the highest persisted suffix | source-verified |
| Field materialization | leased parcels create plantable fields with unique ids | source-verified |
| Auction | `bid_on_land_auction` replaces the internal `settleLeaseAuction` helper; a rent/renewal win becomes a lease, parcel and field | source-verified |
| Tenure | leases write `tenure: 'leased'` with `annualRentCents` | source-verified |

## Gate results

All applicable gates pass: ids are unique, term arithmetic is bounded, and the caller cannot invent rent (pricing is engine/catalog-derived).

No findings at this stage.
