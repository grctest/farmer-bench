# Stage 5 - Guard invocation

Confirm `assertSafeInteger` is the live guard used before values are stored.

## What works

- `assertSafeInteger` (`money.ts:22-27`) normalizes `-0` to `0` and throws `RangeError` for a non-safe integer. It is live in the safe places: scaled-integer conversion (`units.ts:191-205`), ledger account updates (`ledger.ts:198-199`), report folds (`financial-report.ts:186-215`) and NAV (`nav.ts:37-64`).
- `assertNonNegativeInteger` (`money.ts:34-40`) extends it with a non-negative check for physical quantities.
- `addSafeIntegers` checks both operands and the sum, so overflow fails at the boundary (`lat.md/core-primitives.md#Money and rounding`).

## What is broken

- `S-03` (Medium): the guard is not applied on most quantity/money writes. `assertNonNegativeInteger` has one production caller (`markets.ts:1154`). The two shared inventory consumers (`storage-logistics.ts#consumeInventoryQuantity:885-930`, `crop-operations.ts#consumeFertilizerInventory:804-849`) accept and store arbitrary finite numbers.
- `S-05` (Low): `lotQuantityKg` returns a `kg` quantity unchanged without an integer check (`postharvest.ts:221-222`), so the converter never rejects a fractional kg lot.

## Exact fix

Make the inventory mutators (`consumeInventoryQuantity`, `consumeFertilizerInventory`) the enforcement point: `assertNonNegativeInteger` the requested quantity and the computed remainder. Extend `assertSafeInteger` use to money constructors in tool handlers.

## Verdict

The guard is live but narrow; the shared quantity writers bypass it.
