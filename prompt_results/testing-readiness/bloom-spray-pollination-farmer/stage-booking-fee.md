# Stage: booking fee share and settlement truth

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `POLLINATION_BOOKING_FEE_SHARE` in `src/farmbench/engine/apiary-booking-fee.ts:1-2`. |
| Reachable | yes | Imported by `bees.ts:11`, re-exported at `bees.ts:463`, used at `bees.ts:1650-1667` and `registry-apiary-contracts.ts:438-440`. |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | yes | Deposit at signing and the booking settlement both use the same constant. |
| Observable/recoverable | yes | `feeDepositCents`, `depositAppliedCents`, `settlementKind`, `settlementCents` returned (`bees.ts:1698-1702`, `registry-apiary-contracts.ts:529-535`). |
| Settled/durable | yes | `feePosted` and `feeDepositCents` persisted on the contract (`registry-apiary-contracts.ts:463-464`). |
| Repeatable/economical | yes | Duplicate deposit blocked by `DUPLICATE_YEAR` (`registry-apiary-contracts.ts:424-437`); `nightPayable = max(0, settlement - deposit)`. |

## Per-stage trace

- Tool/schema: `accept` action of the apiary contract tool.
- Registration/availability: signing requires living, unreserved colonies
  (`NO_LIVING_COLONIES`, `registry-apiary-contracts.ts:408-423`), so "books
  zero colonies" is impossible at signing; a colony must exist and be briefed
  onto the field (`:475-489`).
- Handler: deposit `= round(feeCentsPerHive * colonyIds.length * 0.25)`
  (`:438-440`); insufficient cash returns `INSUFFICIENT_FUNDS` (`:441-450`).
- Engine mutation: at settlement `depositAppliedCents` uses the same share
  (`bees.ts:1650-1657`); a zero-delivery contract settles at
  `round(fee * colonyIds.length * 0.25)` with kind `booking`
  (`bees.ts:1658-1667`). `nightPayable` subtracts the deposit so the booking
  fee is not paid twice (`bees.ts:1673-1676`).
- Scheduler/Night caller: apiary Night settlement.
- Persisted state/invariants: `assertApiaryContracts` re-derives a booking's
  `settlementCents` from `feeCentsPerHive × colonies × 0.25`
  (`invariants-livestock.ts` per [[invariants#Invariants]] and
  `lat.md/livestock.md:69-73`).
- Observation/alert: `settlementNote` reports the booking-only outcome and the
  posted deposit (`bees.ts:1717-1720`).
- Ledger/NAV: revenue posts to `cash`/`custom_work` (`bees.ts:1739-1757`).
- Source symbol file:line: `apiary-booking-fee.ts:1-2`; `bees.ts:1650-1676`;
  `registry-apiary-contracts.ts:408-536`; `invariants-livestock.ts` (share
  check, referenced from `lat.md/livestock.md:73`).
- Evidence class: source-verified.

## Conclusion

The documented 25% booking share is a single authority shared by the signing
deposit, the zero-delivery settlement and the invariant. A full premium for a
no-delivery contract is not possible. Fully functional.

**Enhancement pass (verdict corrected):** the single-authority statement still holds, but the stage is not
fully functional: `cancel_contract` deletes the contract without reversing the posted deposit, and the offer
reappears afterwards, so accept/cancel repeats the 25% deposit payment
(`registry-apiary-contracts.ts:159-161`, `265-316`, `438-509`). See NEW-01 in
[findings-and-fixes.md](findings-and-fixes.md).
