# Stage 5 - Repair effect

- Status: **works**, with one Medium defect (mixed age basis).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#repairMachine` (444), `#withRecomputedResale` (539), `#applyMachineWear` (262), `src/farmbench/tools/registry/machinery-repair.ts` (320-370).

## What works

- `repairMachine(machine, gain, cost)` returns `withRecomputedResale(machine, condition + gain)`, so a repair raises condition and rewrites `resaleValueCents` from the same full-condition basis in one atomic write.
- `machinery-repair.ts` debits the real repair cost (labour to cash, parts from inventory) behind a `repairLedgerOnceKey` and an `ALREADY_SETTLED` guard, then commits the repaired machine (`:370`). The NAV gain is therefore net of a real cash cost, not a free value bump.
- Wear is symmetric: `applyMachineWear` (`machinery.ts:262-292`) also calls `withRecomputedResale`, so condition and resale move together every tick.

## What is broken

`withRecomputedResale(machine, condition)` without `asOf` uses the engine-hours age proxy, while `machineSaleQuoteCents` and the readouts pass the clock and use calendar age. For an idle, low-hour machine acquired years ago, a repair recomputes NAV with a smaller age factor than the sale quote would: NAV is stale-high relative to realizable cash. `lat.md/scoring.md` acknowledges this NAV-vs-quote split as a reported, not repriced, issue.

## Fix

Thread `state.clock` into every NAV condition write (`withRecomputedResale(machine, condition, state.clock)` in `applyMachineWear`, `repairMachine` and the shop completion path) so NAV and sale quote share one age basis.
