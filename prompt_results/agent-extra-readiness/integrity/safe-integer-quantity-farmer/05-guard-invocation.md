# Stage 5 — Guard invocation: is `assertSafeInteger` the live guard used before values are stored?

**Question.** Find the live callers of `src/farmbench/core/money.ts#assertSafeInteger` and decide whether it is invoked on every quantity and money write or only some.

## The guard

`src/farmbench/core/money.ts#assertSafeInteger` (15-20) rejects anything that is not `Number.isSafeInteger` and normalizes `-0`. `#assertNonNegativeInteger` (27-35) additionally rejects negatives, with the documented purpose "Validates a non-negative integer physical quantity before it is written into farm state."

## Live callers (source-verified)

`assertSafeInteger`:

| Call site | What it guards |
|---|---|
| `money.ts` 11, 43-45, 80-83, 99-105, 158 | money helpers themselves (`moneyFromCents`, `addSafeIntegers`, `applyRatioHalfEven`, `allocateMoney`, `formatCents`) |
| `core/units.ts` 191, 195, 204-205 | `toScaledInteger` / `fromScaledInteger` |
| `engine/ledger.ts` 210-211 | running account totals in `postLedgerEntry` |
| `engine/state/nav.ts` 37, 61-64 | NAV totals before scoring |
| `engine/financial-report.ts` 186-215 | report aggregations |

`assertNonNegativeInteger`:

| Call site | What it guards |
|---|---|
| `engine/markets.ts` 1155 (inside `assertSaleAmounts`, 1141-1159) | sale quantity only when the lot unit is **not** `kg`, `lb` or `L` |

There is no other production caller. `src/farmbench/public/core.ts` re-exports both (73-80), which makes them reachable but not authoritative (`lat.md/public-api.md` line 17 makes the same reachability-versus-authority distinction).

## What works

- Every ledger write and read is covered by safe-integer checks (see [04-money-postings.md](04-money-postings.md)).
- NAV cannot publish an unsafe total.
- The `kg`/`lb`/`L` exemption in `assertSaleAmounts` is deliberate: those are the continuous mass/volume sale units acknowledged in `lat.md/marketing-channels.md` line 133.

## What is broken or missing

### M2 (Medium) — the guards are absent from every inventory write

The documented guarantee that physical quantities pass `assertNonNegativeInteger` (`lat.md/core-primitives.md` line 23, `lat.md/persistence.md` line 31) is not implemented at the write seams:

- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (873-917) — the single inventory-deduction helper, called by `markets.ts` (1053), `value-added-processing.ts` (1050), `forage.ts` (821, 853), `perennial-blocks.ts` (1216, 1300), `flower-enterprise.ts` (731), `diversified-enterprises.ts` (1603) and `markets-specialty.ts` (1186, 1552, 1601) — validates only finite/positive and over-draw.
- `src/farmbench/engine/postharvest.ts#processHarvestLot` writes `keptUnits` and the raw remainder without a guard.
- `src/farmbench/engine/value-added-processing.ts` writes `outputKg` at 1117.
- `src/farmbench/engine/care.ts` 675 and `src/farmbench/engine/consultation.ts` 1010 write two-decimal kg remainders.
- `src/farmbench/tools/registry-work-order-planting.ts` 566-581 writes seed remainders.

The hub does not fill the gap for mass/volume because it exempts those units ([06-hub-assertion.md](06-hub-assertion.md), M1).

## Fix

Call the guard at the choke points, not at every arithmetic step:

1. In `consumeInventoryQuantity`, before constructing the remainder: unit-aware `assertNonNegativeInteger` for discrete units and a continuous guard (`Number.isFinite`, `>= 0`, bounded decimal places) for mass/volume.
2. In `processHarvestLot`, `processValueAddedBatch`, `creditCareReserves`/feed consumption, consultation rations and seed draw-down: same guard on every written `quantity` and `valueCents`.
3. At the dispatcher, validate `quantity`/`qty` arguments with the same unit-aware rule so a caller mistake returns `VALIDATION_ERROR` before a handler runs.
