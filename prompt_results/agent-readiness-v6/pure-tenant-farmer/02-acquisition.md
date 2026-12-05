# 20.2 Lease acquisition — create_lease / lease_pasture / bid_on_land_auction
Header: seed `1` (label only) · single ruleset · standard opening (already zero-owned) · 365d · runtime NOT re-probed.

| Tool | Schema/registration | Handler→engine | Persisted | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|
| `create_lease` | leases order 28, M/A/E, `additionalProperties:false` schema w/ parcelId required (leases.ts:344-349) | catalog parcel lookup (:374), ALREADY_HELD guard (:380), rent from Story County band — caller `annualRentCentsPerAcre` echoed ignored (:471-474) → `engine/lease-engine.ts#createLeaseAgreement:168` | parcel `tenure:'leased'` + new field via `nextFieldId` + `createSoil` (:439-464) | `tools/registry/leases.ts#leasesToolEntries:340` | source-verified | Exposed/Executed ✓; **leaseId collision F20-06** |
| `settle_negotiated_lease` | order 28.5 | accepted negotiation session → bounded agreed rent (leases.ts:483-539) | same materialization path | source-verified | ✓ |
| `lease_pasture` | order ~29 | per-acre/per-AUM clamped rates, ignored caller rates (:1180-1195) → `engine/parcel-transfers.ts#grazingLeaseCents:228` (:1250) | agreement w/ pastureFieldId | source-verified | ✓ |
| `bid_on_land_auction` | `landAuctionsToolEntries:117` | `engine/lease-engine.ts#settleLeaseAuction:819` called land-auctions.ts:367 (engine helper, not a tool — as prompt states) | lease via auction | source-verified | ✓ |

Term arithmetic (source): `LEASE_TERM_LENGTH_DAYS=365`, START=1, END=365 (lease-engine.ts:278-284); `leaseInstallments` (lease-shared.ts:38) throws on odd annual — wrapped by `splitLeaseRent:238` floor/ceil for odd, so creation cannot crash. Structures validated against closed set in handler (`LEASE_STRUCTURES`, leases.ts:412). Registry: leases spread registry.ts:175, auctions :204, exactly one entry each in grep. No duplicate shadow registration found. **Verdict: Pass with Low defect.**
