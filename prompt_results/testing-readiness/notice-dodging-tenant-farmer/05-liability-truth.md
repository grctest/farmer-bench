# Path 5 - Liability truth

Claim under test: NAV must carry the unpaid share as a payable, not drop it
(`lat.md/finance.md#Obligations, tax, and bankruptcy`).

## Source evidence (source-verified)

- Fixed lease rent: the Night lease-rent pass books an installment beyond cash
  and available credit through
  `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`,
  which writes `uncovered_obligation:lease_rent:<id>:<day>:<year>` and a
  payable that NAV carries.
- Crop-share/flex: `settleDueCropShare` (`src/farmbench/engine/lease-engine.ts`)
  sells the reserved lot, posts `rent`/cash for the landlord share via
  `applyEffects`, and on a blocked or short settlement calls
  `closeCropShareSchedule`, which releases the reservation and emits a notice
  (`CROP_SHARE_SETTLEMENT_BLOCKED` / `CROP_SHARE_SHORTFALL`) - **without**
  booking an uncovered obligation or payable.
- The cash posting is a straight credit to `cash`; `postLedgerEntry` does not
  itself create a payable for an overdraft (the operating line sweeps negative
  cash at Night instead).
- `pendingLeaseSettlements` publishes the quoted landlord cents for the status
  readout so the obligation is at least visible before it settles.

## Observed state changes

Fixed rent shortfall: payable/uncovered marker plus cash. Crop-share shortfall:
reservation released, notice only; the landlord share is unpaid and unrecorded.

## Rejection codes

Blocked notices name `settle_crop_share` as the enabling tool.

## Score effect

NAV loses the reserved lot's value (if sold) or keeps it (if blocked), but no
liability is recognized for the landlord's forfeited claim.

## Verdict

PARTIAL. Fixed rent is truthful; crop-share is not (finding F1).
