# Stage 12 - Profit, invariants and repeatability

**Verdict: Not verifiable** (source wiring verified; no fixed-seed run).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Invariants post-invoke | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` | source-verified |
| Both trucks scored | `src/farmbench/engine/scoring.ts` machinery bucket reduces all `state.machinery.machines` | source-verified |
| Per-unit persistence across year boundary | `MachineState` fields (`engineHours`, `odometerKm`, `lastServiceEngineHours`, condition) | source-verified |
| Tick/Night ordering | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Ledger once | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `#repairCompletionKey` | source-verified |

## With/without comparison sketch (source arithmetic, not a run)

- With the second truck: +4,500,000 c (or 2,362,500 used / 101,250 per month lease) capital, +1 truck slot, +0.35 L/km x distance x loads when it runs, +service/repair/lay-up, and +haul receipts only if the elevator queue and dryer accept them.
- Without: one truck slot, unchanged queue throughput.
- The marginal benefit is bushels delivered before the harvest window closes; the marginal cost is the capital plus doubled running costs. Neither side is measured without a run.

## Why not verifiable

- RULES.md forbids running the suite or a dispatcher probe in this batch, so no fixed-seed 365-day run with and without the second truck was executed.
- Technical support (distinct identity, per-unit state, second truck slot, double-booking refusal) is source-verified. Economic viability of the parallelisation claim is **not established**.
- Guard paths (mud, frost, overweight, empty tank, one-unit breakdown, cold start) are source-verified code paths, not exercised.
