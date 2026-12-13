# Stage 12 - Profit, invariants and repeatability

**Verdict: Not verifiable** (source wiring verified; no fixed-seed run).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Invariants post-invoke | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` | source-verified |
| Parlor scored | `src/farmbench/engine/scoring.ts` (machinery bucket) | source-verified |
| Persistence across year boundary | `MachineState` (condition, hours, calibrationDays, linerHours), herd SCC/mastitis, tank state | source-verified |
| Tick/Night ordering | `src/farmbench/engine/tick.ts#runTick`; `machinery-system.ts#createMachinerySystem` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `#repairCompletionKey` | source-verified |

## Reconciliation sketch (source arithmetic, not a run)

- Cost: 9,000,000 c new (or 4,500,000 used / 200,000 per month lease), 28-day lead, maintenance, repairs, lay-up 8,500 c, calibration, discarded milk.
- Benefit: saleable milk at 2x/3x cadence with a working tank, offset by mastitis/SCC and withdrawal losses.
- One seed or a generic dairy margin cannot establish parlor profitability.

## Why not verifiable

- RULES.md forbids the suite and a dispatcher probe, so no fixed-seed 365-day dairy year or second season was executed.
- Technical support is source-verified. Economic viability is **not established**.
