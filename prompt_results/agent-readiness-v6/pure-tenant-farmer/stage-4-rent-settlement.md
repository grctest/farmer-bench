# Stage 4 - Rent and settlement

Verdict: **Fully functional**.

Goal: compare automatic Night installments with public crop-share settlement; verify installments, due dates, splits, caller-price controls, payable-wall visibility and exactly-once postings.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Installments | `leaseInstallments` (`src/farmbench/engine/lease-shared.ts`) splits annual rent into two payments | source-verified |
| Night caller | `leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts`) pays days 1 and 215, docks landlord standing by 4 on a late installment, uses an application key for idempotence | source-verified |
| Uncovered rent | `postUncoveredObligation` books any installment beyond cash+credit as payable, keyed with the installment day | source-verified |
| Payable wall | `upcomingObligationItems` includes `payable` scheduled kinds; `PAYABLE_SCHEDULED_KINDS` includes `CROP_SHARE_KIND` (`crop_share_settlement`) - F20-01 resolved (`obligations-night.ts:52-56`) | source-verified |
| Public crop-share | `settle_crop_share` (`src/farmbench/tools/registry/leases.ts:1590`) -> `settleDueCropShare` (`lease-engine.ts`) | source-verified |
| Flex | `flexLeaseRentCents` with a fallback to the agreed annual-rent basis on settlement exceptions | source-verified |
| Reservation | scheduling a crop-share delivery reserves lot quantity (`cropShareReservedQuantity`); sale/haul cannot consume reserved bushels first; settlement releases it | source-verified |
| Exactly once | Night application keys and reservation release | source-verified |
| Caller prices | not read; landlord cents are quoted from state | source-verified |

## Gate Results

All applicable gates pass: the payable wall and the Night postings share one authority, and settlement is idempotent.

No findings at this stage.
