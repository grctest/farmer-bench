# Stage 4 — Leasing

**Verdict:** Partially functional. Fixed/flex/crop-share/grazing terms, notices, renewals and Night rent are live; rent renegotiation is exposed under two public names that append to the same pending array (F11-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Lease creation/settlement | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#settleDueCropShare` | source-verified | pass |
| Notice/renewal | `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`, `#leaseRenews` | source-verified | pass |
| Rent structures | `parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `#cropShareFiftyFiftyCents`, `#grazingLeaseCents` | source-verified | pass |
| Night rent | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | source-verified | pass |
| Duplicate renegotiation names | `community.ts:1431` (`negotiate_lease`) and `land-auctions.ts:582` (`request_rent_renegotiation`) both append pending requests to `state.landAuctions.renegotiations` with different prefixes and no per-lease pending guard | source-verified | **F11-01** |

## Complete trace

- **Exposed:** `create_lease`, `lease_pasture`, `get_lease_status`, `settle_crop_share`, `give_lease_notice`, `terminate_lease` each registered once; two names for renegotiation (F11-01).
- **Reachable:** requires landlord standing, agreement and owner binding authority; crop-share settlement ignores caller revenue/price/share/bushels via `cropShareLotPriceCents`.
- **Executed:** handlers → lease engine → Night rent; notices/renewals persist.
- **Effective:** flex triggers, 50/50 shares and missed-notice recurrence are engine-owned; `renegotiateLeaseRent` clamps a caller request to the published band.
- **Observable/recoverable:** `get_lease_status` and obligations disclose deadlines; missed-notice recovery exists.
- **Settled/durable:** one rent charge per due date; unique lease ids; snapshots survive year boundary.
- **Repeatable/economical:** a second lease cycle works; two renegotiation names can stack pending requests on one lease (F11-01).
- **Finding link:** F11-01.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Historical stage analysis above is retained; no runtime probe was run.
