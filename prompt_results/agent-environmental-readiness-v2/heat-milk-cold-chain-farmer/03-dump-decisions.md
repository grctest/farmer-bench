# Stage 3 — Dump decisions

`tankDumpNotice`, forced dumps, and whether they actually remove saleable milk.

## What works

- `tankDumpShare` ([[src/farmbench/engine/dairy-operations.ts#tankDumpShare]]) is graded: 0 at or below 4 C, linear to 1 at 9 C.
- `tankDumpNotice` ([[src/farmbench/engine/dairy-operations.ts#tankDumpNotice]]) emits `WARM_TANK` (warm only) or `COOLER_FAILURE`, and stays quiet when nothing dumped.
- A full dump (`dumpShare >= 1`) posts a real ledger loss `dumpedMilkLossCents` against held units on the Night tick ([[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]]).

## What is broken or missing

- Partial dumps do not remove any held milk. `tankDumpShareValue` only scales the newly produced `productUnitsPerHead`; the existing `heldUnits` are untouched and no loss is posted unless the share reaches exactly 1. A tank at 6 C (share ~0.4) keeps all its stored milk saleable while quietly reducing the next milking, so the "forced dump" penalty is understated for the common graded case.
- The dump notice is not the same authority as the dump settlement: the notice in the tick and the notice inferred in `observe-alerts` come from different inputs (see F-M2).

## How to fix

Apply the dump share to `heldUnits` and post the proportional `dumpedMilkLossCents` for any positive share, not only a full dump. See F-H2.
