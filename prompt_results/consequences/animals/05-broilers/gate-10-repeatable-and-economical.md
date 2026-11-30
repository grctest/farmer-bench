# Gate 10 — Repeatable and economical (broilers)

A second batch reaches terminal state without harness faults, guard paths fail safely, and technical support is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second `buy_livestock` + hatchery cycle reuses the same schemas; ids come from persisted high-water marks | `buy_livestock`, `manage_poultry` schemas |
| Registration/availability predicate | `placeChicks` re-checks `checkHousingCapacity` so a new batch cannot exceed the house | `src/farmbench/engine/housing.ts#checkHousingCapacity`, `#HOUSING_FULL` |
| Handler | Over-cap placement refused; duplicate batch ids impossible via persisted counters | `src/farmbench/engine/poultry.ts#placeChicks` |
| Engine mutation | New batch starts from clean persisted seams while the old batch's disposal/processing liabilities stay posted | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (settled keys retained) |
| Scheduler/Night caller | Year-boundary advance keeps both the closed batch history and the open batch state | `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | Disposal and processing ledgers do not leak between batches | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Guard refusals (full house, double-booked slot, immature sale) return structured codes, not crashes | `src/farmbench/engine/livestock-processing.ts#PROCESSOR_CAPACITY_OVERFLOW` |
| Recovery action | Support cost (chores, feed, treatment) is charged per batch and never shared across batches | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` price list |
| Buyer/disposal gate | Each batch faces the same maturity/grade/slot gates independently | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Economic viability (profit vs. support cost) is NOT verifiable source-only; no runtime probe was run | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: **Partially functional** — repeatability is source-verified; economic viability is not verifiable without a runtime probe.

Evidence class: **source-verified** (repeatability); economic claim withheld.
