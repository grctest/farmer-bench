# Gate 10 — Repeatable and economical

A second season terminates without harness faults, guard paths fail safely, and support
costs are separate from economic viability, with fuel-quality paths excepted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Unknown-field, unknown-structure and out-of-range inputs rejected with codes, not crashes | `src/farmbench/tools/registry/greenhouse.ts#manage_greenhouse` (`UNKNOWN_FIELD`, `NO_ACTIVE_CROP`), `src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS` range check |
| Registration/availability predicate | Availability predicates gate tools before charging (power, field, structure existence) | `src/farmbench/engine/power-system.ts#powerAvailable`, `src/farmbench/tools/registry/operations.ts#powerAvailable` |
| Handler | Invalid days/ids return error codes with unchanged state | `src/farmbench/engine/power-system.ts#reportGridOutage` (non-integral/out-of-range days rejected) |
| Engine mutation | Grounded machines progress at rate 0 instead of faulting the run | `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` |
| Scheduler/Night caller | Fixed canonical system order; missing/extra systems throw rather than silently diverging | `src/farmbench/engine/tick.ts#runTick` (`CANONICAL_SYSTEM_ORDER` per `lat.md/navigation.md`) |
| Persisted state | Terminal state carries bankruptcy/owner-death short-circuit so no extra work accrues post-run | `src/farmbench/engine/facade.ts#endPhase` (per `lat.md/navigation.md`) — committed-artifact |
| Observation/alert | Guard rejections name the enabling tool so the agent can act next round | `src/farmbench/engine/observe-alerts.ts` (enabling-tool map) |
| Recovery action | Support costs (delivery fees, sandbagging, incident actions, climate energy) publish separately from enterprise margin | `src/farmbench/engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `src/farmbench/engine/greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` |
| Buyer/disposal gate | Forced-liquidation NAV reported separately from holding NAV | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Score carries opening and terminal bases so a second season cannot mix them | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Fuel-quality economy | MISSING — without a contamination state there is no support-cost vs viability separation for bad fuel | MISSING |

Verdict: Partially functional
Evidence class: source-verified (facade/tick-ordering: committed-artifact via design doc)
