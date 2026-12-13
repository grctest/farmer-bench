# Stage 12 - Profit, invariants and repeatability

**Verdict: Not verifiable** (source wiring verified; no fixed-seed run).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Invariants post-invoke | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` | source-verified |
| Loader and structures scored | `src/farmbench/engine/scoring.ts` (machinery bucket; structure/asset NAV) | source-verified |
| Persistence across year boundary | `MachineState` fields + structure condition/resale | source-verified |
| Tick/Night ordering | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `#repairCompletionKey` | source-verified |

## Reconciliation sketch (source arithmetic, not a run)

- Cost: 3,000,000 c new (or 1,575,000 used / 67,500 per month lease), 5 L/h diesel, 100 h service, repairs, lay-up 8,500 c, sale or auction.
- Benefit: +10 structure condition per construct job, up to +25 per paid `repair_structure`, resale uplift on the structure, cleared bin/silo failure (0.25 spoilage step avoided), service capacity preserved.
- The 10-point construct gain posts no cash itself; the work-order labour/fuel cost is where the loader earns its keep.

## Why not verifiable

- RULES.md forbids running the suite or a dispatcher probe, so no fixed-seed 365-day construction year was executed and no second season was repeated.
- Technical support is source-verified. Economic viability - whether preserved structure value exceeds loader capital and running cost - is **not established**.
