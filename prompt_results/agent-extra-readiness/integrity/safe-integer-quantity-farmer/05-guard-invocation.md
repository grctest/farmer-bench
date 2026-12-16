# Stage 5 — Guard invocation

Question: confirm `assertSafeInteger` is the live guard used before values are stored.

## What works

- `assertSafeInteger`/`assertNonNegativeInteger`/`addSafeIntegers` are used by money and allocation helpers and by many engine writers (e.g. `market-sale-paths.ts` sale amounts, `livestock-value.ts#removeHeadAndValue`, `machinery.ts` prices) (source-verified via grep).
- `src/farmbench/core/money.ts#assertNonNegativeInteger` is explicitly the guard for physical quantities.

## What is broken or missing

- Coverage is partial: many inventory writes compute arithmetic and trust it. `storage-logistics.ts#consumeInventoryQuantity` (line ~904) writes `candidate.quantity - take` with no guard; `care.ts` (line ~676) and `consultation.ts` (line ~1010) write `Math.round(x*100)/100` into inventory lots with no guard. The hub is the backstop, which turns a rounding bug into a failed commit rather than a corrected value (F2).

## Evidence

- Source-verified: grep for the guards; the listed writers.
