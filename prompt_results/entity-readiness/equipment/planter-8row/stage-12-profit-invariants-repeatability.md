# Stage 12 - Profit, invariants and repeatability

**Verdict: Not verifiable** (source wiring verified; no fixed-seed run).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Invariants post-invoke | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` | source-verified |
| Planter scored | `src/farmbench/engine/scoring.ts` (machinery bucket) | source-verified |
| Persistence across year boundary | `MachineState` (condition, calibrationDays), field stand/compaction | source-verified |
| Tick/Night ordering | `src/farmbench/engine/tick.ts#runTick`; `machinery-system.ts#createMachinerySystem` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `#repairCompletionKey` | source-verified |

## Reconciliation sketch (source arithmetic, not a run)

- Cost: 1,800,000 c new (or 945,000 used / 40,500 per month lease), options 45,000/85,000 c, seed, tractor fuel, calibration hours, maintenance, repairs, lay-up 8,500 c, sale or auction.
- Benefit: planted acres and the eventual crop outcome, with stand quality reduced by calibration error and compaction.
- One seed or a reference margin cannot establish planter profitability.

## Why not verifiable

- RULES.md forbids the suite and a dispatcher probe, so no fixed-seed 365-day planting year or second season was executed.
- Technical support is source-verified. Economic viability is **not established**.
