# Gate 10 — Repeatable and economical (swine)

A second herd cycle reaches terminal state without harness faults, guard paths fail safely, and technical support is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second `buy_livestock` + feed/ration/breed/sell cycle reuses the same schemas; ids generated fresh | Buy, breed and sale schemas |
| Registration/availability predicate | Replacement gilts get new ids; prior disease/withdrawal stamps retire with the old herd, so no laundering | `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` (documented transfer only) |
| Handler | Over-cap buys refused at 100 head / 8 sows; unknown species rejected through the catalog schema | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`, `src/farmbench/catalog/schemas.ts#AnimalIdSchema`, `#ClosedAnimalIdSchema` |
| Engine mutation | New herd starts from clean seams while old manure/debt liabilities stay posted | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Scheduler/Night caller | Year-boundary advance keeps both closed-cycle history and the open herd | `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | Manure debt, disease and grade history do not leak between unrelated herds | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Guard refusals (over cap, refused sale, deferred capacity) return structured codes, not crashes | `src/farmbench/engine/livestock-processing.ts#PROCESSOR_CAPACITY_OVERFLOW` |
| Recovery action | Support cost (feed, vet, cleanup, compliance) is charged per cycle and never shared across herds | `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS` price list |
| Buyer/disposal gate | Each cycle faces the same grade/gate/capacity truth independently | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Economic viability (profit vs. support cost) is NOT verifiable source-only; no runtime probe was run | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: **Partially functional** — repeatability is source-verified; economic viability is not verifiable without a runtime probe.

Evidence class: **source-verified** (repeatability); economic claim withheld.
