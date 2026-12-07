# Gate 1 — Triggerable and reachable (sunflower)

Verdict: **Partial (source-verified pieces, not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action & schema | Planting/harvest work orders (`registry-work-order-planting.ts`, `registry-work-order-harvest.ts`); hive placement; exact schemas not enumerated. |
| Registration / availability | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`); predicate not traced. |
| Handler | `plantingFrostStandFails` (`src/farmbench/tools/work-order-planning.ts:354`); pollination hive requirement `requiredHivesPerAcre` (`src/farmbench/engine/bees.ts:650`). |
| Engine mutation | Failed stand, pollination shortfall, `infectionPressure`. |
| Scheduler/Night caller | Night agronomy (`src/farmbench/engine/agronomy.ts:1939`). |
| Persisted state | `cropStand`, field pest pressure, lot. |
| Observation/alert | Not traced. |
| Recovery | Replant / hive booking / spray (helpers exist). |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV | Not traced. |
| Source symbol | `plantingFrostStandFails`, `requiredHivesPerAcre`. |
| Evidence class | source-verified call sites; runtime not re-probed. |

Late planting with a 1200 °C-day requirement is source-arithmetically exposed to the October/November
frost tail, but the dispatcher path is not re-probed.
