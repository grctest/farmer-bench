# Gate 10 — Repeatable and economical (sheep)

A second season or flock cycle reaches terminal state without harness faults, guard paths fail safely, and technical support is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second `buy_livestock` + graze/mineral/chore/shear cycle reuses the same schemas; ids generated fresh | Buy, graze, chore and shear schemas |
| Registration/availability predicate | Replacement herds get new ids; old herd's disease/copper/shear stamps retire with it, so no laundering | `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` (stamps follow documented transfer, not reset) |
| Handler | Over-cap buys refused at 80 head; duplicate shear in one year refused | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`, `src/farmbench/engine/animal-enterprises.ts#shearWool` |
| Engine mutation | New flock starts from clean seams while old liabilities stay posted | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Scheduler/Night caller | Year-boundary advance keeps both closed-season history and the open flock | `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | Paddock rest, copper stamps and wool history do not leak between unrelated herds | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Guard refusals (over cap, unrecovered paddock, duplicate shear, refused sale) return structured codes, not crashes | `src/farmbench/engine/grazing.ts#checkRotation` |
| Recovery action | Support cost (mineral, drench, shear, guardians) is charged per season and never shared across flocks | `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS` price list |
| Buyer/disposal gate | Each season faces the same copper/withdrawal/grade gates independently | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Economic viability (profit vs. support cost) is NOT verifiable source-only; no runtime probe was run | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: **Partially functional** — repeatability is source-verified; economic viability is not verifiable without a runtime probe.

Evidence class: **source-verified** (repeatability); economic claim withheld.
