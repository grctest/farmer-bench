# Canonical hash and money guards

## Runtime probe (this session)

`bun -e` against `src/farmbench/core/canonical.ts` and `src/farmbench/core/money.ts`:

| Input | Result |
|---|---|
| `canonicalHash({v: NaN})` | throws `TypeError: Canonical JSON does not allow non-finite numbers` |
| `canonicalHash({v: Infinity})` | same `TypeError` |
| `canonicalHash({v: -Infinity})` | same `TypeError` |
| `canonicalHash({v: Number.MAX_SAFE_INTEGER + 2})` | throws `TypeError: Canonical JSON integer values must be safe integers` |
| `canonicalHash({v: -0})` | **hashes** (`a7f0600597db...`) - `-0` serializes as `0` |
| `moneyFromCents(NaN)` | throws `RangeError: cents must be a safe integer` |
| `assertSafeInteger(1.5)` | throws `RangeError: value must be a safe integer` |
| `allocateMoney(100, [0, 0])` | throws `RangeError: money allocation requires a positive total weight` |
| `roundHalfEvenRatio(1, 0)` (number args, untyped caller) | throws `TypeError` from BigInt mixing - a typed caller cannot reach this; with bigint args it is `RangeError: denominator must not be zero` |

## What the code does (source-verified)

`src/farmbench/core/canonical.ts` (102-111) rejects non-finite numbers and unsafe integers, and maps `-0` to `'0'` before `JSON.stringify`. `src/farmbench/core/money.ts` brands integer cents, validates safe integers, uses `bigint` intermediates for half-even ratios and largest-remainder allocation, and re-asserts the safe range after rounding.

## Verdict

PASS. No probe produced a stable "poisoned" hash: invalid values throw; `-0` is normalized deterministically (the same digest as `0`), which is the correct comparability behaviour. `lat.md/provenance-integrity.md` says canonicalization rejects `-0`; it actually normalizes it (doc fix, F1).
