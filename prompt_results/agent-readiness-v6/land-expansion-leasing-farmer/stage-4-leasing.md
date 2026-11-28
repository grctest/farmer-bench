# Stage 4 — Leasing

**Verdict:** Partially functional. Fixed/flex/crop-share/grazing terms, notices, renewals and Night rent are live; rent renegotiation is exposed under two public names that append to the same pending array (F11-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Lease creation/settlement | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement:159`, `#settleDueCropShare:1023` | source-verified | pass |
| Notice/renewal | `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay:15`, `#missedNoticeRecurrenceDay:52`, `#leaseRenews:25` | source-verified | pass |
| Rent structures | `parcel-transfers.ts#flexLeaseRentWithTriggerCents:140`, `#cropShareFiftyFiftyCents:167`, `#grazingLeaseCents:208` | source-verified | pass |
| Night rent | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight:282` | source-verified | pass |
| Duplicate renegotiation names | `src/farmbench/tools/registry/community.ts:1431` (`negotiate_lease`, domain community) and `land-auctions.ts:582` (`request_rent_renegotiation`, domain leases) both append pending requests to `state.landAuctions.renegotiations` with different prefixes and no per-lease pending guard | source-verified | **F11-01** |

## Complete trace

- **Exposed:** `create_lease`, `lease_pasture`, `get_lease_status`, `settle_crop_share`, `give_lease_notice`, `terminate_lease` each registered once; two names for renegotiation (F11-01).
- **Reachable:** requires landlord standing, agreement and owner binding authority; crop-share settlement ignores caller revenue/price/share/bushels and uses a delivered graded lot via `cropShareLotPriceCents`.
- **Executed:** handlers → lease engine → Night rent; notices/renewals persist.
- **Effective:** flex triggers, 50/50 shares and missed-notice recurrence are engine-owned; `renegotiateLeaseRent` clamps a caller request to ±10% of fair rent.
- **Observable/recoverable:** `get_lease_status` and obligations disclose deadlines; missed-notice recovery path exists.
- **Settled/durable:** one rent charge per due date; unique lease ids; snapshots survive year boundary.
- **Repeatable/economical:** a second lease cycle works; two renegotiation names can stack pending requests on one lease (F11-01).
- **Finding link:** F11-01.
