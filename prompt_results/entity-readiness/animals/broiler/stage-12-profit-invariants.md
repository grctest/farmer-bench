# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional** (source-verified; economic result not established).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tick/observation | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`; `poultryFlockObservation` live in `observe-alerts.ts` | source-verified |
| Ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` sums herd `valueCents` into NAV (scoring.ts ~592) | source-verified |
| No daily unrealized gain | `daily_product_units_per_head: 0`; weight gain does not post a ledger entry (the tick only updates `avgWeightKg`) | source-verified |
| Invariants | `assertStateInvariants` | source-verified |
| Repeatability | second batch is source-supported (12 batches, shared hatchery seam) but was not run | not verifiable |

## Findings

- Economic viability: not established. 130c/lb is a provisional anchor and no 365-day fixed-seed run was performed.
- Technical support: the per-batch loop is supported; BR-F02, BR-F04 and BR-F05 are the material gaps.
- Suggested probe (operator authorisation required): seed 1, `realism_v1`, broiler-only opening, two consecutive batches (84 days each), compare FCR, sale proceeds and NAV; then a heatwave seed to confirm carcass-weight sensitivity.
