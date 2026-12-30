# Guard invocation

**Scope:** confirm `assertSafeInteger` is the live guard used before values are stored.

## Source trace (live callers)

`assertSafeInteger` (`src/farmbench/core/money.ts:15`) is invoked directly from:

| Caller | File / line | On store path? |
|---|---|---|
| `moneyFromCents` | `core/money.ts:11` | money helper |
| `addSafeIntegers` | `core/money.ts:43–45` | NAV/ledger deltas (`runner/replay-cursor.ts:180,185,347`) |
| `applyRatioHalfEven` | `core/money.ts:80–83` | money helper (no engine caller) |
| `allocateMoney` | `core/money.ts:99,105` | money helper (no engine caller) |
| `formatCents` | `core/money.ts:158` | formatting |
| `toScaledInteger` / `fromScaledInteger` | `core/units.ts:191,195,204,205` | `compliance.ts:72`, `marketing-contracts.ts:1399` (not inventory) |
| `financial-report.ts` sums | `engine/financial-report.ts:186,199,201,215` | reporting |
| NAV sums | `engine/state/nav.ts:48,72,73,75` | scoring |
| ledger sums | `engine/ledger.ts:210,211` | posting accumulation |

**It is not called from `src/farmbench/engine/state/invariants.ts` (0 textual occurrences) and not from any inventory-quantity write path.**

`assertNonNegativeInteger` (`core/money.ts:27`) — the guard the docs say physical quantities must pass — has exactly **one** live production caller: `assertSaleAmounts` (`src/farmbench/engine/markets.ts:1162`, call at `1171`), reached from `sellSpotLot` (`markets.ts:951`). Even that path exempts `kg`/`lb`/`L` from the integer requirement.

Published helpers named in `lat.md/core-primitives.md#Money and rounding` with no engine caller: `applyRatioHalfEven` (`core/money.ts:74`), `allocateMoney` (`core/money.ts:95`); `moneyFromCents` is only called by `allocateMoney`; `roundHalfEvenRatio` only by `applyRatioHalfEven`. `fromScaledInteger` (`core/units.ts:199`) has no production caller outside `units.ts`/`public/core.ts`.

## Runtime evidence (seed 1)

**P5 (runtime-probed):**

- `assertSafeInteger(1.5)` → throws `qty must be a safe integer`
- `assertSafeInteger(-1)` → **accepts** (signed; expected for money)
- `assertSafeInteger(2^53)` → throws
- `assertNonNegativeInteger(1.5)`, `(-1)`, `(2^53)` → all throw
- `addSafeIntegers(2^53, 2)` → throws `sum must be a safe integer`

## What works

- The money helpers (`moneyFromCents`, `addSafeIntegers`, `applyRatioHalfEven`, `allocateMoney`, `formatCents`) are correctly guarded and fail loudly on unsafe/fractional cents.
- Ledger sums and NAV/reporting are guarded.
- `toScaledInteger`/`fromScaledInteger` enforce safe integers where used.

## What is broken or missing

1. **The guard is opt-in, not universal.** There is no single write barrier: adding an inventory writer that skips the helper bypasses the guard silently. The invariant hub is the only universal post-write check, and it exempts mass/volume.
2. **`assertNonNegativeInteger` is effectively advisory for physical quantities**: one live caller in the sale path; zero calls in fertilizer application, post-harvest, storage, or the invariant hub. This contradicts `lat.md/core-primitives.md#Money and rounding`.
3. **Published helpers with no caller** (`applyRatioHalfEven`, `allocateMoney`, `fromScaledInteger`) are dead weight under this lens; they do not protect any live quantity write.

## Fix

- Call `assertNonNegativeInteger` at every inventory write boundary (`consumeInventoryQuantity` in `storage-logistics.ts:1036`, `consumeFertilizerInventory` in `crop-operations.ts:798`, `processHarvestLot` in `postharvest.ts:508`, `sellSpotLot` in `markets.ts:951`) for quantity fields that must be integers, or define an explicit `assertQuantity(unit, value)` helper that exempts mass/volume by contract and assert it is called on all writes.
- Remove the mass/volume exemption in `assertNonNegative` (see [06-hub-assertion.md](06-hub-assertion.md)) if the safe-integer quantity contract is the target.
- Either wire `applyRatioHalfEven`/`allocateMoney` into the proration paths that currently duplicate rounding, or document them as public-API-only helpers (finding F6).

## Status

- Evidence class: `lat.md` + `source-verified` + `runtime-probed` (P5)
- Outcome: **guard exists and works where called, but is not the universal pre-store guard the docs describe**.

