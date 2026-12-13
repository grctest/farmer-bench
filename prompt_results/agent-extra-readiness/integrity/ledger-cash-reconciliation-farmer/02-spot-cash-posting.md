# Stage 2 - Spot cash posting

Does a cash sale post to the ledger and move `finance.cashCents` by exactly the same amount?

## What works

- `sellSpotLot` (`src/farmbench/engine/markets.ts:940-1125`) is the shared spot-sale engine used by exchange sales (`market-system.ts:1789`), forward delivery (`marketing-contracts.ts:1262`) and lease settlements (`lease-engine.ts:1333`). For a cash settlement it computes `cashCents = farm.finance.cashCents + revenueCents` (`markets.ts:1049-1050`) and posts a balanced entry whose cash debit is exactly `revenueCents` (`markets.ts:1067-1108`), so the arithmetic and the journal agree.
- The post goes through `postLedgerEntry`, which validates entries, requires balanced totals and re-checks `assertLedgerBalanced` (`ledger.ts:147-181,255`).
- Other cash writers follow the stronger pattern of reading the ledger back: `payOrAccrue` callers set `cashCents: accountBalanceCents(ledger,'cash')` (e.g. `automation.ts:458-469`, `finance/compliance-night.ts:67-81`, `finance/transfers-night.ts:389-401`, `livestock-husbandry.ts:1704-1715`).
- Tool-level sales commit through the dispatcher, which runs the hub (`dispatcher.ts:1538-1554`), so a mismatch aborts the call.

## What is missing / residual risk

- `markets.ts:1049` is an arithmetic update rather than a ledger read. It is correct today because the posting's cash leg is exactly `revenueCents` and no `onceKey` is passed. If a future edit adds a `onceKey` (postLedgerEntry then returns the ledger unchanged on replay, `ledger.ts:154-159`) or a second cash leg, the arithmetic would silently diverge from the journal. See `L-05`.

## Verdict

Functional. Cash sale, ledger and `finance.cashCents` move together in the same returned state.
