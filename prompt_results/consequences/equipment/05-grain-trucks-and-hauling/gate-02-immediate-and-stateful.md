# Gate 02 — immediate-and-stateful

Immediate and stateful — the first material effect changes persisted quantity, quality, condition, contamination, inventory, capacity or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Same haul/booking tools as Gate 01 | `src/farmbench/tools/registry/logistics.ts#haulDistanceKm`; `#rankHaulDestinations` |
| Registration/availability predicate | Overload/axle/frost/CDL/unbooked predicates refuse before mutation with coded refusal | `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb` |
| Handler | `applyHaulWorkOrder` mutates truck/order/lot/elevator/inventory on first legal effect | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Engine mutation | Bushel/tonnage conversion, road burn, wear hazard, received-lot creation `L-<order.id>-ELEV` | `src/farmbench/engine/elevator.ts#truckLoadsForBushels`; `#DEFAULT_BUSHEL_WEIGHT_LB`; `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`; `#chargedRoadKm` |
| Scheduler/Night caller | Activation persists order effects; Night advances delivery/wet-holding clocks | activation + Night tick |
| Persisted state | MISSING — dedicated crash/spill-release state object for truck/trailer grain loss is not persisted; truck/order/lot/elevator/inventory/safety state is persisted | crash/spill-release object MISSING; haul state persisted |
| Observation/alert | Coded load-gate refusals disclose cause, limits and enabling action before mutation | `HaulLoadGateCode` refusals |
| Recovery action | Split-load and rebook mutate persisted booking/quantity state | split/rebook handlers |
| Buyer/disposal gate | Received lot carries provenance to buyer settlement | `L-<order.id>-ELEV` provenance |
| Ledger/NAV settlement | Handling fee posts once per receipt | `src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU` |

Verdict: Partially functional

Evidence class: source-verified
