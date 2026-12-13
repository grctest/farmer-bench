# Stage 12 - Profit, invariants and repeatability

**Verdict: Not verifiable** (source wiring verified; no fixed-seed run).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Invariants post-invoke | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` | source-verified |
| Wagon scored | `src/farmbench/engine/scoring.ts` (machinery bucket) | source-verified |
| Persistence across year boundary | `MachineState` (condition, engineHours, odometer, calibrationDays), herd `fedTMRUntil*`, ration lots | source-verified |
| Tick/Night ordering | `src/farmbench/engine/tick.ts#runTick`; `machinery-system.ts#createMachinerySystem` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `#repairCompletionKey` | source-verified |

## Reconciliation sketch (source arithmetic, not a run)

- Cost: 3,500,000 c new (or 1,800,000 used / 78,000 per month lease), 5 L/h diesel plus wear cash, 100 h/500 km service, repairs, lay-up 8,500 c, sale or auction.
- Benefit: complete ration multiplier (1.0 vs 0.75/0.5) plus a 7-day 1.1 milk top-dress, against the feed value consumed.
- One seed or a reference dairy margin cannot establish this wagon's profitability.

## Why not verifiable

- RULES.md forbids the suite and a dispatcher probe, so no fixed-seed 365-day dairy year or second season was executed.
- Technical support is source-verified. Economic viability is **not established**.
