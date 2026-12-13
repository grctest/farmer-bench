# Stage 4 - Rent and settlement

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Paths: automatic `leaseRentNight` installments vs public `settle_crop_share`;
flex/crop-share settlement.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | `settle_crop_share` registered once, phase `M/A/E` | `tools/registry/leases.ts:1604-1900` | source-verified |
| Settled once | Pass | fixed rent posts on days 1 and 215 with a per-lease/per-year/per-day ledger once key; replay cannot double post | `engine/finance/obligations-night.ts#leaseRentNight` (353-461) | source-verified |
| Settled once | Pass | a shortfall posts once to accounts payable via `postUncoveredObligation` and docks landlord standing once | `obligations-night.ts:386-457`; `#uncoveredObligationOnceKey` (294-350) | source-verified |
| Effective | Partial | only days 1/215 trigger rent; a lease created later is never charged the earlier installment, so it can owe nothing until day 215 (T-01) | `obligations-night.ts:367-368`; `lease-engine.ts#leaseRentDueToday` (421-434) | source-verified |
| Effective | Pass | flex and crop-share leases do not post cash installments; they settle through the share path (`payableLeaseInstallmentCents` returns 0) | `lease-engine.ts:441-451` | source-verified |
| Exposed | Pass | `settle_crop_share` requires a lease, a crop/lot for share delivery (or a flex cycle), and prices with the current market quote; caller price marks are ignored | `leases.ts:1604-1900` | source-verified |
| Effective | Pass | crop-share landlord split (50%) and flex rent use engine formulas (`cropShareFiftyFiftyCents`, `flexLeaseRentWithTriggerCents`) and persist the settlement parameters in program funds | `tools/registry/leases.ts:1741-1760,1874-1895`; `engine/parcel-transfers.ts` | source-verified |
| Executed | Pass | `settleDueCropShare` on Night consumes the scheduled share item, sells the reserved lot, pays the landlord share, releases the reservation on failure | `lease-engine.ts#settleDueCropShare` (1160-1400) | source-verified |
| Payable wall | Pass | `CROP_SHARE_KIND` (`crop_share_settlement`) is in `PAYABLE_SCHEDULED_KINDS`, so the item appears on the wall (F20-01 re-verified resolved) | `engine/lease-shared.ts:17`; `lease-engine.ts:1119`; `obligations-night.ts:57-62` | source-verified |
| Payable wall | Partial | the scheduled item's amount is the gross revenue (crop-share) or the base annual rent (flex), not the landlord's settled share, so the wall overstates (T-04) | `leases.ts:1741-1745,1874-1880`; `lease-engine.ts:1160-1300` | source-verified |
| Observable | Pass | settlement returns the scheduled id, lease, structure, lot, bushels, price, revenue | `leases.ts:1895-1900` | source-verified |
| Recoverable | Pass | a failed settlement releases the reservation with a notice rather than losing the lot | `lease-engine.ts:1147-1360` | source-verified |

## Notes

- Fixed rent is exactly-once and visible on both the wall and the NAV liability line.
- The timing gap (T-01) is the main rent defect; the share path is otherwise complete.
- Nothing was executed.
