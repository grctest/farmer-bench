# Stage 3 — Book value

Question: is `resaleValueCents` a live state field that the sale debits, or a display-only number?

## What works

- **source-verified** `machine.resaleValueCents` is persisted on each machine and recomputed by `withRecomputedResale` whenever condition changes (`machinery.ts:539-552`), including wear, fires and repairs.
- **source-verified** NAV reads it directly: `collectRawSums.machinery` sums `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts:775-777`).
- **source-verified** The sale's gross quote is `realisticResaleValueCents(machine, condition, clock)`, which equals the same basis used to maintain `resaleValueCents` (given the same `asOf`), and the machine is removed on sale (`sellMachine`, `equipment-acquisition.ts:78-99`).

## What is broken

- **source-verified** `resaleValueCents` is only equal to the quote if it was last recomputed with the same clock; a machine whose value was stamped earlier can have a stale `resaleValueCents` (NAV) versus a fresh `machineSaleQuoteCents` (sale). The sale does not assert they agree.

Fix: derive NAV from `machineSaleQuoteCents(machine, clock)` (or assert equality) so the book mark and the sale quote cannot diverge.
