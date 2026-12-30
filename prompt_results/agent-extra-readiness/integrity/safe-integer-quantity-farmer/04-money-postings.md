# Money postings

**Scope:** do all cash and price fields remain non-negative safe integers after each posting?

## Intent (lat.md)

- `lat.md/finance.md`: `postLedgerEntry` validates each entry, rejects unbalanced postings, and appends a monotonic `POST-` sequence; `assertLedgerBalanced` guards every state check.
- `lat.md/core-primitives.md#Money and rounding`: money is integer cents; `assertSafeInteger` rejects out-of-range values; negative totals are valid money (so signed cash is allowed), while physical/owed amounts must be non-negative.

## Runtime evidence (seed 1)

- **P4 (runtime-probed):** direct `postLedgerEntry` calls:
  - valid 10000 debit / 10000 credit → accepted;
  - fractional 100.5 → `REJECTED: ledger entry amount must be a positive safe integer`;
  - negative −100 → rejected;
  - unsafe `2^53` → rejected;
  - unbalanced 100 / 99 → `REJECTED: ledger posting is not balanced: debits 100 != credits 99`.
- **P4 (runtime-probed):** `moneyFromCents(1.5)` rejected (`cents must be a safe integer`); `addSafeIntegers(2^53−1, 2)` rejected (`sum must be a safe integer`); `applyRatioHalfEven` overflow rejected.
- **P4b (runtime-probed):** live `sell_spot` of 100 bu corn at evening:
  - code `OK`, `cashCents = 10045885` (safe integer);
  - journal entries: `cash` debit `46000` / `crop_sales` credit `46000`, `marketing` debit `115` / `cash` credit `115` — every amount is a positive safe integer;
  - `assertStateInvariants` PASS.
- **P6 (runtime-probed):** `assertStateInvariants` rejects fractional `finance.cashCents` (`must be a safe integer`), unsafe `cashCents`, and negative `debtCents`.

## What works

- The ledger is the single write path for money; `validatePostingEntries` (`src/farmbench/engine/ledger.ts:664`) rejects non-safe-integer, zero and negative entry amounts at the boundary.
- Balance equality is enforced before the journal is appended.
- The invariant hub checks money fields are safe integers, and debt/loans/values non-negative, on every commit.
- Live settlement produces integer cents end-to-end; cash is intentionally signed (negative cash is a valid borrowed state, per `lat.md/core-primitives.md`), so "non-negative" applies to owed balances and posting amounts rather than to cash.

## What is broken or missing

- No safe-integer defect found in the money posting path.
- One edge interaction is recorded under [08-evidence-settlement.md](08-evidence-settlement.md): `validatePostingEntries` refuses **zero**-amount entries, so a post-harvest rounding residual can surface as a `HARNESS_ERROR` (`ledger entry amount must be a positive safe integer`). That is a caller-side rounding issue, not a money-invariant hole.
- `lat.md/finance.md` describes `postLedgerEntry` validating entries but does not state the "positive (non-zero) safe integer" rule that callers must respect; a one-line doc note would prevent the above surprise.

## Fix

- None required for the invariant itself.
- For the zero-amount edge, either skip zero-value postings in callers or make `validatePostingEntries` tolerate an explicit zero-amount line with a documented reason; see [findings-and-fixes.md](findings-and-fixes.md) (F5).

## Status

- Evidence class: `lat.md` + `source-verified` + `runtime-probed` (P4, P4b, P6)
- Outcome: **works**.

