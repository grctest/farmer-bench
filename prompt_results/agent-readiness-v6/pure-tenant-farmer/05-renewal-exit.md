# 20.5 Renewal and exit — notice day 185, auto-renewal, termination release
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Step | Tool/engine | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Notice | `give_lease_notice` | filedDay = clock.day (caller forged day echoed ignored :1748); stores `lease_notice:{id}:{day}:{year}` + legacy key (:1749-1758); returns timely=`day<=noticeDay` (:1786) | `tools/registry/leases.ts:1729`; deadline `engine/lease-shared.ts#leaseNoticeRequiredDay:17` =185 (:14) | source-verified | Observable ✓ |
| Renewal decision | Night day-185 only | `renewLeasesOnNoticeDay:1324` early-return unless `clock.day===185` (:1329); called `lending-night.ts:144`; timely→terminated (:1389-1396), else renews at `leaseRenewalTerms` rent + parcel rent sync (:1363-1388); missed-notice recurrence `missedNoticeRecurrenceDay:22` (lease-shared) | `engine/lease-engine.ts#renewLeasesOnNoticeDay`, `engine/leases.ts#leaseRenews:21` | source-verified | Executed ✓; parcel-less skip **F20-05** |
| Renegotiate | `request_rent_renegotiation` (land-auctions.ts:582) → `renegotiateLeaseRent:909` (lease-engine, caller at :1631) | lease-engine.ts | source-verified (existence+caller) | ✓ |
| Immediate terminate | `terminate_lease` | flips `terminated:true`, drops scheduled items for lease (:1814-1825); advisory early-termination/improvement cents, **no cash posts** (:1845-1874) | `tools/registry/leases.ts:1796` | source-verified | **Effective ✗ F20-02: parcel+field NOT removed, planting not gated on terminated lease** |

Possession check: materialized field/parcel created at leases.ts:439-464 are never removed by either termination path in the read code; agronomy's lease filter only skips *conservation-restricted* fields (agronomy.ts:1196-1214). A terminated tenant can therefore keep planting the field rent-free (no gate found in read paths) — the prompt's “fields/parcels released consistently” fails. **Verdict: Partial.**
