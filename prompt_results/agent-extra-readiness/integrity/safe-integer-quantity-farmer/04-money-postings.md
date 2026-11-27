# Stage 4 — Money postings

## Question

Do all cash and price fields remain non-negative safe integers after each posting?

## Evidence

- **Source-verified:** `src/farmbench/engine/ledger.ts#postLedgerEntry:141-199` calls `assertSafeInteger` on accumulated account totals (`:185-186`); `src/farmbench/core/money.ts#moneyFromCents:17-18`, `#addSafeIntegers:45-52`, `#applyRatioHalfEven:81-92`, `#allocateMoney:102+` all assert safe integers. `state/invariants.ts#assertNonNegative:1231-1351` checks `finance.cashCents`, loan balances, ledger account totals and other money fields with `Number.isSafeInteger` and non-negativity.
- **Runtime-probed:** seed-1 postings (`soil_test`, `buy_machine`) left `cash`/`ledger` at `10,000,000 → 9,997,000 → 8,527,000`, all safe integers; `assertSafeInteger(1.5,'probe')` threw `probe must be a safe integer`.

## Verdict

**Works.** No finding at this stage.
