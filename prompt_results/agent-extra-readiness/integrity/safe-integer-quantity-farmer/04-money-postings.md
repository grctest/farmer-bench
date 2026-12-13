# Stage 4 - Money postings

Do all cash and price fields remain non-negative safe integers after each posting?

## What works

- `postLedgerEntry` validates positive safe-integer entry amounts (`ledger.ts#validateEntries`, `:604-623`) and updates account totals with `assertSafeInteger` (`ledger.ts:198-199`).
- Cash parity with `finance.cashCents` is checked by `assertLedger` on every hub invocation (`invariants.ts:1139`), and `finance.cashCents` is itself required to be a safe integer (`invariants.ts:1533-1535`).
- NAV folds pass through `assertSafeInteger` (`nav.ts:37-64`), and financial reports guard running totals (`financial-report.ts:186-215`).
- `toScaledInteger` asserts its rounded output is safe (`units.ts:191-195`).

## What is missing

- `S-04` (Medium): the hub's money sweep is partial. `assertNonNegative` scans parcels' market/mortgage values, debt, term loans, property-tax accrued, operating line, negative-cash/insolvent days, inventory value, machine values, structure resale, livestock value/feed reserve, apiary value, obligation amounts, ledger account totals and scheduled amounts (`invariants.ts:1422-1515`) - but not, for example, labour wages payable, contract `receivableCents`, insurance premium/settled amounts, market/option margin and premium fields, or individual ledger posting entry amounts beyond the aggregate balance. A corrupt money field outside the list passes the hub.
- Not every money write calls `assertSafeInteger`: its live callers are `units.ts`, `financial-report.ts`, `ledger.ts` and `nav.ts` (source grep), not the tool handlers that construct most money fields.

## Exact fix

Add the remaining money-bearing seams to the hub sweep (or validate them in their owning domain invariant), and use `assertSafeInteger` at the tool/engine boundary where a money field is first constructed.

## Verdict

Partially swept: core cash and ledger totals are guarded; many money fields are not.
