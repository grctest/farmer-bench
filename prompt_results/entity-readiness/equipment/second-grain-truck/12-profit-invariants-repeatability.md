# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence class: **source-verified** for structure; no fixed-seed dispatcher run was executed, so no runtime success is claimed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All with/without tools are registered. |
| Reachable | PASS | Both trucks acquirable; opening cash covers purchase. |
| Executed | PASS | Handlers and Night systems wired. |
| Effective | PARTIAL | Both assets' cash/hours/km/condition/NAV persist; economic comparison is arithmetic only. |
| Observable and recoverable | PASS | Status/observation expose both units. |
| Settled and durable | PASS | Invariants at post-invoke; NAV includes both machines. |
| Repeatable and economical | NOT VERIFIED | No runtime probe; economic viability not established. |

## Complete trace

- **Public tool/action and schema.** Acquisition (`buy_machine`/`lease_machine`/`sell_machine`), operations (`haul_load`, `refuel`, `repair_machine`, `lay_up_machine`, `schedule_maintenance`, `calibrate_equipment`), disposal (`list/settle/relist_machine_auction`), read tools (`get_machinery_status`, `get_elevator_matrix`, `get_action_capacity`).
- **Registration/availability.** Verified in `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`#providerVisibleTools`/`#availableToolsForState`/`#exportToolSchemas` (844–1171).
- **Handler.** Verified per stages 1–11.
- **Engine mutation / Night caller.** `src/farmbench/engine/tick.ts#runTick` drives the four-phase clock; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` runs wear, fuel, breakdown, odometer, lay-up, cold exposure and scheduled maintenance every tick/Night; `src/farmbench/engine/observe.ts#buildObservation` publishes state.
- **Persisted state/invariants.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (127) checks duplicate machine ids (1363), machine→structure refs (799), work-order→machine refs (934–940) and machine money bounds (1568–1574); dispatcher calls it on post-invoke state (`dispatcher.ts`, 1618–1625) and at effect/tick boundaries.
- **Observation/alert.** `buildObservation` (`observe.ts`), `observe-alerts.ts` enabling-tool map (`unload_grain → GRAIN_TANK_FULL`, etc., 4462).
- **Ledger/NAV settlement.** `src/farmbench/engine/ledger.ts#postLedgerEntry` is the single posting authority; cash is recomputed from `accountBalanceCents(ledger,'cash')`. `src/farmbench/engine/scoring.ts#scoreFarmRun` sums every machine's `resaleValueCents` into the `machinery` NAV bucket (780–784, 882–893) — both trucks are included; liabilities (term loans, deferred maintenance) are separate buckets.
- **Exact source symbols.** `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`.

## Entity-specific checks

- **With/without reconciliation (source arithmetic only):** new truck 4,500,000¢ (used 2,362,500¢, lease 101,250¢/mo) + 7-day lead; fuel line `distanceKm × 0.35 × loads` per truck; maintenance at 100 h/500 km; lay-up 8,500¢/yr; repair `parts+labour`; sale/auction net of 3% + 15,000¢. The counterfactual — extra bushels delivered before the harvest window closes — cannot be established without a run.
- **Shared bottlenecks bound the upside:** per-buyer receiving bands (logistics.ts 120–142), bin free space (`storageCapacityAvailable`, 762–767) and the 500 bu/h dryer (drying.ts 372) cap the marginal value of a second truck; two trucks re-order capacity rather than create it at a saturated buyer.
- **Second season:** hours, `odometerKm`, condition, `lastServiceEngineHours` and `coldExposureCount` are persisted on `MachineState` and keyed by `machineId`, so a second 365-day path can read the same second truck's accumulated state; `withRecomputedResale` keeps NAV synced to condition across the year boundary.
- **Guard paths fail safely:** documented in stage 11.
- **Technical support vs economic viability:** support is strong (every mechanic wired per ID); viability is unproven and is further weakened by TR2-USED-NAV, TR2-OWNER-FREIGHT-FUEL and TR2-QUEUE-IDLE-UNPOSTED. Per the prompt, generic or one-seed profitability cannot establish this entity's economics.

## Findings

- No new finding. This stage is **Not verifiable** because runtime re-probe was forbidden, not because a defect was found.

Back to the [pack index](README.md).
