# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional** (source-verified; economic result not established).

| Gate | Evidence | Class |
|---|---|---|
| Tick/observation | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatability | 114-day gestation + 160-day interval fit 365; farrow-to-finish durability not run | not verifiable |

## Findings

- Economic viability: not established (no fixed-seed run; provisional prices).
- Technical support: strong; SW-F02 (age clock) and SW-F04 (facility capacity) are the material gaps.
- Suggested probe (authorisation required): seed 1, `realism_v1`, 2 sows + 20 finishers; breed, farrow, wean and sell one litter; compare NAV against a missing-soy run (must be strictly worse).
