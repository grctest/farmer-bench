# 5. Liability truth

**Requirement:** NAV must carry the unpaid share as a payable, not drop it.

## Design basis

- `lat.md/scoring.md#NAV and outcomes`: `computeNav` is the single source of truth; `obligations` holds payables and contracted lease rent; `leaseRentLiability` is an audited bucket already inside `obligations`.
- `lat.md/finance-night.md#Transfers and compliance`: an uncovered cash obligation is booked once per year as an `accounts_payable` via `postUncoveredObligation`, so a cash-poor farm still carries the loss.
- `lat.md/land-water.md#Leases`: `get_lease_status` publishes pending crop-share settlements with their quoted landlord cents.

## Source paths

- `src/farmbench/engine/scoring.ts#non...` / `#outstandingObligationsCents` (line ~1670) → sums `state.obligations`, contractor bookings, `accounts_payable`, `taxes_payable`, mortgages, `contractedLeaseRentCents(state)`, wages payable and withheld pay.
- `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (line 1640) → **excludes** `flex` and `crop_share` structures; counts fixed rent with `paid = day < state.clock.day`.
- `src/farmbench/engine/lease-engine.ts#settleDueCropShare` (line 1192) and `closeCropShareSchedule` (~line 1160) → on a blocked/shortfall settlement it releases the reservation, removes the schedule and emits a notice only.
- `src/farmbench/engine/lease-engine.ts#applyLeaseClawback` → the positive contrast: it credits `accounts_payable` for cash shortfalls through `postUncoveredObligation`.

## Observed (seed 1, `runtime-probed`)

| Case | Result |
|---|---|
| Fixed lease at day 185 (probe A2) | NAV `obligations` = `54000` (remaining day-215 installment of a 108,000c annual lease) — fixed rent is carried |
| 46,000c scheduled `crop_share_settlement` (no valid lot) | `computeNav(state).obligations`: `0` with and without the schedule → `obligationDeltaFromSchedule: 0`; NAV total identical (`22245700`) |
| `upcomingObligationItems(state, 30)` | lists the same 46,000c item as a payable |
| `settleDueCropShare` on the missing-lot schedule | `CROP_SHARE_SETTLEMENT_BLOCKED`; schedule removed (`scheduledAfter: 0`); `accounts_payable: 0`; NAV obligations after: `0` |
| Day-1 unpaid cash installment (probe D) | `accounts_payable: 54000` plus `contractedLeaseRentCents` counts both installments (`108000`) → `navObligations: 162000`, while true remaining owed is `108000` (double-count on the due day) |

## Rejection codes and score effects

- `CROP_SHARE_SETTLEMENT_BLOCKED` (`enablingTool: settle_crop_share`) — no liability posted.
- `CROP_SHARE_SHORTFALL` — notice only; no liability posted.
- Blocked settlement leaves NAV unchanged, i.e. the unpaid landlord share is silently dropped.
- On the due day the uncovered cash installment is counted twice (`contractedLeaseRentCents` + `accounts_payable`), overstating obligations by one installment (54,000c on the starting lease).

## Verdict

**Fail.**

- An unsettled or blocked crop-share share is not a NAV liability: `contractedLeaseRentCents` excludes `crop_share` and `flex`, `outstandingObligationsCents` does not count `CROP_SHARE_KIND` scheduled items, and `settleDueCropShare`'s blocked path never calls `postUncoveredObligation`. The observation still advertises the payable through `upcomingObligationItems`, so the readout and NAV disagree.
- When a fixed-rent installment is unpaid on its due day, obligations double-count it (contracted rent assumes any installment day in the past was paid, while the uncovered portion is simultaneously in `accounts_payable`).

## Fix

- `src/farmbench/engine/scoring.ts#outstandingObligationsCents`: include unsettled `CROP_SHARE_KIND` scheduled amounts (the `amountCents` at the current quote) in `obligations`, mirroring `CROP_SHARE_KIND` in `PAYABLE_SCHEDULED_KINDS`.
- `src/farmbench/engine/lease-engine.ts#settleDueCropShare` (`closeCropShareSchedule` callers for `CROP_SHARE_SETTLEMENT_BLOCKED` / `CROP_SHARE_SHORTFALL`): post the unpaid landlord share through `postUncoveredObligation` with `accountId: 'rent'` so an `accounts_payable` liability survives the released schedule.
- `src/farmbench/engine/scoring.ts#contractedLeaseRentCents`: mark an installment paid only when its due day is strictly before today **and** no uncovered obligation marker for that installment exists (or drive `paid` from ledger once-keys), so the day-of due shortfall is not counted twice.
