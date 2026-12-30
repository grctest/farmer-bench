# Hash integrity (canonical hash and money guards)

## Contract

`canonicalHash` must refuse or neutralise non-finite and unsafe values rather than
producing a stable poisoned hash (`lat.md/core-primitives.md`, "Random draws and
canonical hashing"). Money and numeric helpers must keep integer-cent arithmetic
and safe-integer bounds (`lat.md/core-primitives.md`, "Money and rounding" and
"Numerics, errors, and fallbacks").

## Source inspected

- `src/farmbench/core/canonical.ts#canonicalHash` (68)
- `src/farmbench/core/canonical.ts#encode` (136; non-finite at 139-146; unsafe
  integer at 143-147; `-0` normalisation at 150)
- `src/farmbench/core/money.ts#assertSafeInteger` (16),
  `assertNonNegativeInteger` (27), `addSafeIntegers` (38), `roundHalfEvenRatio`
  (49), `applyRatioHalfEven` (61), `allocateMoney` (79)
- `src/farmbench/core/numerics.ts#assertFiniteNumber` (3), `roundHalfEven` (10)

## Runtime observations (`seed: "1"`)

### Canonical hash

| Input | Outcome |
|---|---|
| `NaN` | `TypeError`: `Canonical JSON does not allow non-finite numbers` |
| `Infinity` | `TypeError`: non-finite |
| `-Infinity` | `TypeError`: non-finite |
| `Number.MAX_SAFE_INTEGER + 1` | `TypeError`: `Canonical JSON integer values must be safe integers` |
| `1e308` | `TypeError`: unsafe integer |
| `-0` | Hashes as `0`; `canonicalHash(-0) === canonicalHash(0)` is `true` |
| `{ nested: { value: NaN } }` | `TypeError`: non-finite |
| `undefined` | `TypeError`: `Canonical JSON does not allow values of type undefined` |
| `1n` | `TypeError`: bigint not allowed |
| `() => 1` | `TypeError`: function not allowed |

Result: **pass** — no non-finite or unsafe value yields a digest, and `-0` is
neutralised so a sign flip cannot change canonical identity.

### Money and numeric guards

| Call | Outcome |
|---|---|
| `assertSafeInteger(NaN)` | `RangeError` |
| `assertSafeInteger(Infinity)` | `RangeError` |
| `assertSafeInteger(MAX_SAFE_INTEGER + 1)` | `RangeError` |
| `assertSafeInteger(1.5)` | `RangeError` |
| `assertNonNegativeInteger(-1)` | `RangeError` |
| `addSafeIntegers(MAX_SAFE_INTEGER, 1)` | `RangeError` |
| `roundHalfEvenRatio(1n, 0n)` | `RangeError`: denominator must not be zero |
| `applyRatioHalfEven(100, 1, 0)` | `RangeError`: denominator must not be zero |
| `allocateMoney(moneyFromCents(100), [0, 0])` | `RangeError`: positive total weight |
| `allocateMoney(moneyFromCents(100), [NaN])` | `RangeError`: weight must be a safe integer |
| `assertFiniteNumber(Infinity)` | `RangeError`: must be finite |
| `roundHalfEven(1e20)` | `RangeError`: rounds outside the safe integer range |

Result: **pass** — every zero-divisor, overflow and non-finite input fails closed
with `RangeError`.

## Verdict

**Conformant.** The canonical hash and money/numeric primitives refuse or
neutralise every degenerate input tested; no poisoned canonical hash was produced.
