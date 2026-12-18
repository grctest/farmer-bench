# 01 - Canonical hash and money guards

Prompt criterion 4: `canonicalHash` refuses or neutralises non-finite values
rather than producing a stable poisoned hash.

## `core/canonical.ts#canonicalHash` (68-70) via `#encode` (88-215)

Runtime probe (`/tmp/opencode/probe57.ts`):

| Input | Result |
|---|---|
| `{v: NaN}` | `TypeError: Canonical JSON does not allow non-finite numbers` |
| `{v: Infinity}` | same `TypeError` |
| `{v: 2**53}` | `TypeError: Canonical JSON integer values must be safe integers` |
| `-0` | serialized as `"0"` (normalized, not rejected) |
| `{v: 42}` | stable digest |

`encode` also rejects circular references, sparse arrays, accessor properties,
symbol keys, non-plain prototypes, non-string `Map` keys and the reserved
`$farmbenchType` key; object keys, `Map` entries and `Set` values are sorted by
UTF-16 code units (`compareCodeUnits`). The digest is prefixed with
`farmbench-canonical-json-v1\0` (`hashCanonicalBody`, 54-58), so a value from
another format cannot be mistaken for one of these.

## `core/money.ts`

Runtime probe:

| Call | Result |
|---|---|
| `moneyFromCents(NaN)` | `RangeError: cents must be a safe integer` |
| `moneyFromCents(1.5)` | same `RangeError` |
| `assertSafeInteger(2**53)` | `RangeError: value must be a safe integer` |
| `roundHalfEvenRatio(1n, 0n)` | `RangeError: denominator must not be zero` |
| `roundHalfEvenRatio(1, 0)` (untyped) | `TypeError: Invalid mix of BigInt and other type` |
| `allocateMoney(100c, [0, 0])` | `RangeError: requires a positive total weight` |
| `allocateMoney(100c, [])` | `RangeError: requires at least one weight` |

`#assertSafeInteger` (15-20) is the shared gate; `#assertNonNegativeInteger`
(27-35) additionally rejects negatives for physical quantities;
`#addSafeIntegers` (38-46) checks both operands and the sum;
`#applyRatioHalfEven` (74-92) re-asserts the result; `#allocateMoney` (95-154)
uses a `bigint` intermediate with largest-remainder allocation.

The untyped `roundHalfEvenRatio(1, 0)` path is an INFO-level ergonomics gap:
the zero-denominator guard is `denominator === 0n`, which is false for the
number `0`, so the later bigint arithmetic throws a generic `TypeError` first.
TypeScript callers cannot reach it.

## `-0` documentation

`lat.md/provenance-integrity.md#Canonical hashing` now says the encoder
"normalizes `-0` to `0`", matching the code (`encode` 111). The previously
reported doc mismatch is resolved.
