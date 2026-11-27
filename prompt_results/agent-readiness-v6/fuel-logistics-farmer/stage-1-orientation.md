# Stage 1: Orientation — fuel-logistics farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — status, market, shocks, capacity and observation expose tanks, lots, deliveries, burn demand and warnings.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Machinery/input/shock/capacity/observation tools | `machineryToolEntries` `tools/registry/machinery.ts:690`; `inputsToolEntries` `registry/inputs.ts:136`; `observability/...` | source-verified | pass |
| Usable fuel above reserve | `lowFuelReserveObservation` `machinery.ts:1198-1209`; `observe-views.ts:2515` | source-verified | pass |
| Pending deliveries & burn demand | `observe.ts:251` projects `input_order`/`fuel_delivery`; `get_action_capacity` | source-verified | pass |
| Shock warnings | `supplyShockPriceMultiplier` `supply-shocks.ts`; `observe` shock readouts | source-verified | pass |

## Complete trace
- **Tools**: `refuel` (machinery, M/A/E), `order_input` (inputs), `get_machinery_status`, `get_input_market`, `get_supply_shocks`, `get_observation`.
- **State**: `machinery.machines[].fuelTankL`, `state.inventory` diesel lots, `state.scheduled` `fuel_delivery`.
