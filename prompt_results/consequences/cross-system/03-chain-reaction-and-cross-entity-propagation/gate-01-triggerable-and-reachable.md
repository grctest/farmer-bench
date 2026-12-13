# Gate 01 — Triggerable and reachable

A public tool, work order or Night path creates the local failure; narrative adjacency does not count.

## Trace tuple

- **Public tool/action and schema**: `buy_livestock`/`move_herd`, `plant_field`/`spray_field`, `repair_machine`, `manage_water_ops`, `pause_work_order`, `sell_product`, `file_complaint`-style community actions.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]], [[src/farmbench/tools/registry.ts#availableToolsForState]].
- **Handler**: per-domain registry handlers.
- **Engine mutation**: disease episode, wet-hours stamp, wear/grounding, burst, drift complaint, injury.
- **Scheduler/Night caller**: `livestock`, `agronomy`, `machinery`, `labor`, `markets`, `finance` in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `HealthEpisodeState`, `InventoryLotState`, `MachineState`, `FieldState`, `NeighbourState`, `WorkerSeamState`.
- **Observation/alert**: origin and hop notices with enabling tools.
- **Recovery action**: treat, dry, repair, contain, apologise.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbol**: [[src/farmbench/engine/tick.ts#runTick]].
- **Evidence class**: source-verified.

## Assessment

Each origin failure in the propagation matrix is reachable through a registered tool or a Night system: buy/move a sick animal, harvest wet grain, break a machine mid-order, let a water right lapse or burst a pipe, spray toward a neighbour, injure the owner. No gate-1 finding.

**Result: PASS.**
