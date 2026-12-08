# Stage 5 - Collection

Question: does the Night pass move the receivable to cash on the due day exactly once, and does
a withdrawn or rebooked sale fail closed?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Due filter | `settleDueForwardContracts` | deferred_pay, receivable > 0, payment date <= today | `src/farmbench/engine/marketing-contracts.ts:821` |
| Phase gate | same | only `postingClock.phase === 'evening'` | `src/farmbench/engine/marketing-contracts.ts:822` |
| Caller | market system pass | `settleDueForwardContracts(next, clock, grainHandling)` | `src/farmbench/engine/market-system.ts:435` |
| Cash posting | same | cash debit / receivables credit | `src/farmbench/engine/marketing-contracts.ts:843` |
| Exactly once | same | receivable set to 0 and status settled | `src/farmbench/engine/marketing-contracts.ts:888` |
| Collection items | `settleDueCollections` | evening-only, pays scheduled `collection` items | `src/farmbench/engine/marketing-contracts.ts:316` |

## What works

- On the due date (or later), the full receivable moves from `receivables` to `cash` in one
  balanced posting, and the contract is zeroed and marked settled, so a replay pays nothing.
- The due check is `<=`, so a missed day is caught up on the next evening rather than lost.
- Buyer default is handled in the same pass before the collection posting.

## What is broken or missing

- **Collection runs in the evening market pass, not the Night pass** as the docs describe. It
  works, but the phase is not what an agent reading `lat.md/finance-night.md` would expect.
- No storage fee is deducted at collection (it was never booked).
- "Withdrawn or rebooked sale" is not a reachable public action in the code I traced; I could not
  verify a fail-closed path for it. The contract status is not re-checked in the due filter, so a
  contract already marked `defaulted` that still carries a receivable is collected in full at its
  payment day. (`cancel_forward_contract` only accepts status `open`, so a delivered contract
  cannot be cancelled afterwards - enhancement correction.)

## Fixes

- Move collection to the documented Night settlement (or update the docs) and re-check contract
  status in the due filter.
- Deduct the persisted storage fee at collection if it was not deducted at booking.
- Add regressions: due-day collection pays once; a replay is a no-op; a cancelled-but-delivered
  contract still collects only the receivable (never twice).
