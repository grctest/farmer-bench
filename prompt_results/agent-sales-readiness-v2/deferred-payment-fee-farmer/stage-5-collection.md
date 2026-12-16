# Stage 5 - Collection

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `marketing-contracts.ts#settleDueForwardContracts` (832-989), `src/farmbench/engine/market-system.ts` Night caller.

## What works

On the evening of the payment day (or later), a deferred-pay contract with a positive receivable posts one collection: `cash` debit for `receivable - haircut`, `marketing` debit for any haircut, `receivables` credit for the full receivable; it then zeroes `receivableCents` and marks the contract `settled`. A re-run finds no due payment, so the collection is at most once. A withdrawn/rebooked contract (receivable 0 or status not pending) fails closed. The haircut branch additionally applies standing loss, blacklist and a bounded collection item.

## What is broken

No storage fee is deducted at collection (nothing to deduct - stage 2), so the net cash is the gross receivable less any default haircut.

## Fix

Once the fee is charged, net it exactly once (at recognition or collection) and report `grossReceivableCents`, `storageFeeCents`, `haircutCents` and `cashCents` on the collection result.
