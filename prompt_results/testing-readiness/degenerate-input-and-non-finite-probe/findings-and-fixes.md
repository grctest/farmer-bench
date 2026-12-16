# Findings and fixes - degenerate-input and non-finite probe

Severity-ranked. No guard weakened, no fixture edited.

## F1 - LOW: docs say canonical JSON rejects `-0`; it normalizes it (runtime-probed)

- Where: `lat.md/provenance-integrity.md#Canonical hashing` ("rejects ... `-0`") vs `src/farmbench/core/canonical.ts` (102-111: `Object.is(value, -0) ? '0' : JSON.stringify(value)`).
- Why it matters: the actual behaviour is deterministic and correct for comparability (`-0` and `0` hash identically), but the doc implies a rejection that never happens, so a reader could design around a throw that does not exist.
- Fix: change the doc to "normalizes `-0` to `0`".

## F2 - INFO: untyped callers can bypass the bigint contract

- Where: `src/farmbench/core/money.ts#roundHalfEvenRatio`.
- Why it matters: with number arguments a zero denominator throws a generic `TypeError` ("Invalid mix of BigInt and other type") instead of the intended `RangeError: denominator must not be zero`. TypeScript callers cannot reach it, but JS callers can.
- Fix: coerce/check argument types at entry (`typeof numerator !== 'bigint'` -> `TypeError` with a clear message) or accept `number | bigint` and convert.

## Checks that held

- `canonicalHash` rejects NaN, +/-Infinity and unsafe integers with `TypeError`; no poisoned digest is produced.
- `-0` normalizes to `0`, so sign flips cannot change a hash.
- `moneyFromCents(NaN)` and `assertSafeInteger(1.5)` throw `RangeError`; `allocateMoney` rejects zero total weight.
- `removeHeadAndValue` returns early at zero head and never divides by a zero herd head.
- `stockingDensityAuHa` rejects non-positive acres before dividing; `weightAtAgeKg` rejects non-finite age.
- Zero-acre harvests yield zero quantity, which the sale paths refuse as non-positive.
- `reconcileNavBreakdown`/`assertNavBreakdownReconciles` and the invariant hub keep NAV finite and reconciled; handler state is invariant-checked before commit.
