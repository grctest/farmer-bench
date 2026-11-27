# Stage 2 — Spot cash posting

## Question

Does a cash sale/test post to the ledger and move `finance.cashCents` by exactly the same amount?

## Intended contract

`lat.md/finance.md#Ledger`: double-entry postings move cash on the ledger and in `finance` together.

## Evidence

- **Source-verified:** `src/farmbench/engine/ledger.ts#postLedgerEntry:141-199` validates balanced debit/credit totals (`:162-172`) and safe-integer accumulations (`:185-186`); handlers update `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (e.g. `field-work.ts#soil_test:795` uses direct decrement with a balanced posting at `:753-769`).
- **Runtime-probed:** `soil_test({fieldId:'F-001'})` seed 1 → `OK`, `costCents:3000`, `accountBalanceCents(ledger,'cash')=9,997,000`, `finance.cashCents=9,997,000` (delta −3,000, postings 2). `buy_machine({used:true})` → `OK`, both values `8,527,000` (postings 3).

## Verdict

**Works for normal postings.** No finding at this stage.
