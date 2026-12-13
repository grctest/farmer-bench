# Stage 3 - Book value

Question: `resaleValueCents` - is it a live state field that the sale debits, or a display-only number?

## What works

- `resaleValueCents` is a persisted `MachineState` field (`src/farmbench/engine/machinery.ts:521`) and is live: `withRecomputedResale` rewrites it on every condition change (`machinery.ts:599-608`), storm/cold writes use the same function (`lat.md/scoring.md`, "Storm damage and resale already converge").
- It is the machinery NAV input: `collectRawSums` sums `machine.resaleValueCents` into the machinery bucket (`src/farmbench/engine/scoring.ts:814-817`, folded at 925, 984, 1007).
- It is not the sale quote: `sell_machine` ignores the stored field and recomputes `machineSaleQuoteCents` from condition/hours/age (`src/farmbench/tools/registry/machinery.ts:1512-1516`), then removes the machine through `sellMachine` (`src/farmbench/engine/equipment-acquisition.ts:83-103`).

## What is broken or missing

- The stored `resaleValueCents` and the as-of sale quote are two different numbers because the opening fleet's stored resale is the catalog anchor at stamped condition with no hours/age/haircut (`src/farmbench/engine/scenario.ts:601-640`), while the quote applies all three. NAV reads the stored field, the sale pays the quote. See FB-48-01.
- `sellMachine` itself only removes the machine and (optionally) credits cash; it does not post gain/loss. That is safe today because it has exactly one caller (the `sell_machine` tool at `machinery.ts:1588`), but it is a trap for a future caller.

## Fix

See FB-48-01. Optionally move the gain/loss posting into `sellMachine` so the disposal accounting cannot be bypassed by a new caller.
