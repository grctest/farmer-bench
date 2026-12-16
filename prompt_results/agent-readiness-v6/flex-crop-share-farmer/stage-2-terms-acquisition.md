# Stage 2 — Terms and acquisition

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `create_lease` with `parcelId`, optional `acres`, `annualRentCentsPerAcre`, `structure`, `leaseId`, plus `bid_on_land_auction`, support fixed/flex/crop-share terms, parcel eligibility, materialized field/parcel state, engine-derived reserves/fees and duplicate guards?

## Trace

| Element | Value |
|---|---|
| Public tools | `create_lease`, `give_lease_notice`, `terminate_lease`, `bid_on_land_auction`, `get_land_auctions` |
| Registration | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` |
| Engine | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` (236), `#LEASE_TERM_LENGTH_DAYS` (365), `#LEASE_TERM_START_DAY` (1), `#LEASE_TERM_END_DAY` (365), `#leaseIdentityConflict` (duplicate id / second active lease on a parcel), `#nextLeaseSequenceId` |
| Auction | `bid_on_land_auction` (order 107) calls the internal `#settleLeaseAuction` (909); rent/renewal wins become a lease, sale wins become a cash parcel purchase.
| Structures | fixed, flex, 50/50 crop-share, pasture per acre/AUM via `parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `#cropShareFiftyFiftyCents` |
| Persisted state | lease agreements, fields/parcels materialized
| Ledger/NAV | closing costs/deposits engine-priced
| Invariant | lease/scheduled invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
