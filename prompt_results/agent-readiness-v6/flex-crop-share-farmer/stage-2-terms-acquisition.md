# Stage 2 — Terms and acquisition

Persona question: can the agent bind fixed/flex/crop-share terms to a catalog parcel, and bid a lease at auction, without forging economics?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `create_lease`, `settle_negotiated_lease`, `bid_on_land_auction` |
| Reachable | Pass (source-verified) | requires parcel catalog id; owner binding authority |
| Executed | Pass (source-verified) | handlers materialize parcel+field and append agreement |
| Effective | Pass (source-verified) | rent derived from catalog, caller rent rejected/ignored |
| Observable/recoverable | Pass | `ALREADY_HELD`, `UNKNOWN_PARCEL`, `UNAUTHORIZED_BINDING`, `VALIDATION_ERROR` with fields |
| Settled/durable | Partial | agreement persisted; auction settlement traced to live caller; NAV path not re-probed |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `create_lease` (`leases.ts:348`) takes `parcelId`, optional `acres`, `structure`, `leaseId`, `landlordId`. `settle_negotiated_lease` (`:500`) binds an accepted negotiation. `bid_on_land_auction` (`land-auctions.ts:236`).
- **Registration/availability:** each has exactly one entry, domain `leases`, phase `M/A/E`.
- **Handler:** `create_lease` invoke (`leases.ts:354`); auction `bid_on_land_auction` calls `settleLeaseAuction` (`land-auctions.ts:369`).
- **Engine mutation:** appends `LeaseAgreement`, leased `LandParcelState`, and a plantable field with monotonic `nextFieldId`; auction path settles via `settleLeaseAuction` (`lease-engine.ts:887`).
- **Scheduler/Night caller:** none for creation; rent settlement is stage 3.
- **Persisted state/invariants:** `leaseIdentityConflict` rejects duplicate lease id and a second active lease on the same parcel/pasture field (`lease-engine.ts:186`); `nextLeaseSequenceId` derives ids from persisted suffixes (`:219`).
- **Observation/alert:** result data returns the lease plus `fieldId`, `annualRentCentsPerAcre`, `ignoredArgs`.
- **Ledger/NAV:** creation itself does not post; rent posts later. Auction settlement posts through its handler.
- **Source symbols:** `createLeaseAgreement`, `leaseIdentityConflict`, `nextLeaseSequenceId`, `settleLeaseAuction`, `leasesToolEntries`, `landAuctionsToolEntries`.
- **Evidence class:** source-verified.

## Notes

`create_lease` derives per-acre rent from the catalog (`catalogLeaseRentPerAcreCents`, `leases.ts:136`) and reports a caller `annualRentCentsPerAcre` under `ignoredArgs` (`:488`), so caller rent cannot set the price. `settleLeaseAuction` is not a separate public tool; it is the internal helper behind `bid_on_land_auction`, as the docs state.
