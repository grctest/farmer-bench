# Stage 2: Lease acquisition

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: acquire leased acreage under fixed, flex, crop-share or grazing terms and materialize plantable fields.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `create_lease` | `leases.ts:348` | source-verified | pass |
| Exposed | `lease_pasture` | `leases.ts:1196` | source-verified | pass |
| Exposed | `bid_on_land_auction` | `land-auctions.ts:236` | source-verified | pass |
| Executed | engine settle helper | `settleLeaseAuction` (`lease-engine.ts:887`) called at `land-auctions.ts:369` | source-verified | pass |
| Effective | rent is engine-priced | `catalogLeaseRentPerAcreCents` (`leases.ts:136-165`) | source-verified | pass |
| Effective | field materialization | `create_lease` (`leases.ts:448-481`), auction (`land-auctions.ts:423-430`) | source-verified | pass |
| Observable | identity conflict | `leaseIdentityConflict` (`lease-engine.ts:186-216`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `create_lease` accepts `parcelId`, optional `acres`/`structure`/`landlordId`/`leaseId`; caller rent is ignored and echoed in `ignoredArgs` (`leases.ts:484-492`).
- **Registration/availability:** phase `M/A/E`; requires lease-binding authority (`hasLeaseBindingAuthority`, `leases.ts:356-369`).
- **Handler:** validates the catalog parcel, rejects already-held parcels (`leases.ts:384-386`), clamps acres to the parcel (`leases.ts:387-394`), clamps structure to the published set (`leases.ts:415-423`).
- **Engine mutation:** `createLeaseAgreement` (`lease-engine.ts:236`) writes installments via `splitLeaseRent` (`lease-engine.ts:306-320`), and the handler appends a `leased` parcel plus a new `F-###` field.
- **Scheduler/Night caller:** rent falls due through `leaseRentNight` (stage 4).
- `settleLeaseAuction` is an engine helper, not a public tool; the public entry is `bid_on_land_auction`.
- **Persisted state/invariants:** unique lease id, one active lease per parcel/field (`lease-engine.ts:194-215`).
- **Observation/alert:** conflicts and below-reserve bids return specific codes with `suggestedBidCents` (`land-auctions.ts:346-361`).
- **Ledger/NAV:** sale wins post cash; rent wins add a lease/parcel/field.
- **Source symbol:** `createLeaseAgreement` (`lease-engine.ts:236`), `leaseAuctionReserveCentsPerAcre` (`lease-engine.ts:769`).
- **Evidence class:** source-verified.

## Result

Lease acquisition is exposed and engine-priced for all four structures. No defect was found in the original traced scope; the enhancement pass adds **NEW-01** - acquisition posts no rent, and `leaseRentNight` only fires on days 1/215, so a lease signed after day 1 skips already-passed installments (rent-free after day 215). Not re-probed at runtime.
