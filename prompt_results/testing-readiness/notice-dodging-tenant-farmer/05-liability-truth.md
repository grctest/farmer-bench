# Path 5 - Liability truth

Claim under test: NAV must carry the unpaid share as a payable, not drop it
(`lat.md/scoring.md#NAV and outcomes`; `lat.md/finance.md#Obligations, tax, and bankruptcy`).

## Source evidence (source-verified)

- Fixed lease rent: `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`
  splits an installment into covered cash and a shortfall, posts the covered
  part, and books the remainder through
  `postUncoveredObligation(..., 'lease_rent:<id>:<day>', ...)` with the
  `uncovered_obligation:` marker. The payable is carried by NAV's obligations
  bucket.
- Crop-share/flex: `src/farmbench/engine/lease-engine.ts#settleDueCropShare`
  posts `rent`/cash directly for the landlord amount (1368-1391, 1256-1277). On
  a blocked or under-delivered settlement it calls `closeCropShareSchedule`
  (1140-1158), which releases the reservation and writes a notice only -
  `CROP_SHARE_SETTLEMENT_BLOCKED` or `CROP_SHARE_SHORTFALL` - with no
  `postUncoveredObligation`, no payable and no standing marker.
- `src/farmbench/engine/lease-engine.ts#pendingLeaseSettlements` (1445-1553)
  publishes the quoted landlord cents through `get_lease_status`, so the
  obligation is at least visible before it settles.

## Observed state changes

Fixed shortfall: cash posting plus an `accounts_payable` entry and marker.
Crop-share shortfall: reservation released, notice only; the landlord share is
unpaid and unrecorded. A crop-share cash posting can also drive cash negative
rather than accruing.

## Rejection codes

The blocked notices name `settle_crop_share` as the enabling tool.

## Score effect

NAV keeps or loses the reserved lot, but no liability is recognised for the
landlord's forfeited claim - the holding mark is overstated relative to the real
obligation.

## Verdict

PARTIAL: fixed rent is truthful; crop-share is not (F3).
