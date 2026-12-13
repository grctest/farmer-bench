# Stage 12 - Profit, invariants and repeatability

**Verdict: Not verifiable** (source wiring verified; no fixed-seed run).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Invariants post-invoke | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` | source-verified |
| Tank scored | `src/farmbench/engine/scoring.ts` (machinery bucket) | source-verified |
| Persistence across year boundary | `MachineState` (condition, hours, calibrationDays), herd `tankTempC`, `milkUsedL` | source-verified |
| Tick/Night ordering | `src/farmbench/engine/tick.ts#runTick`; `machinery-system.ts#createMachinerySystem` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `#repairCompletionKey` | source-verified |

## Reconciliation sketch (source arithmetic, not a run)

- Cost: 2,200,000 c new (or 1,100,000 used / 50,000 per month lease), 14-day lead, maintenance, repairs, lay-up 8,500 c, discarded milk.
- Benefit: shipped milk at graded quality, kept below 4 C.
- One seed or a generic dairy margin cannot establish tank profitability.

## Why not verifiable

- RULES.md forbids the suite and a dispatcher probe, so no fixed-seed 365-day year or second season was executed.
- Technical support is source-verified. Economic viability is **not established**.
