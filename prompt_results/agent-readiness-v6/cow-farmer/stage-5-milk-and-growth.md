# Stage 5 — Milk and growth (cow)

**Stage verdict:** Partially functional.

**Scope:** `manage_livestock collect/set_milking/dry_off`, `manage_dairy get_dairy_status/cool_tank/service_cooler`, parlor/robot gate, Wood's curve, components/SCC, tank cooling/dump, beef `growth_curve`/`age_class` and `manage_markets weight`; persisted quality reaching settlement.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`cool_tank`, `service_cooler`, `get_dairy_status`) | source-verified | Registered in animal-care group. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/animal-care.ts:1307-1340` (`service_cooler`) | source-verified | Sets `capacityCPerTick = COOLER_DEFAULT_CAPACITY_C_PER_TICK`. |
| Engine mutation | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#dairyTankTick`, `#shouldDryOff`, `#milkComponentPricing`, `src/farmbench/engine/calibrated-livestock.ts#woodLactationYieldLbPerDay` | source-verified | Calibrated curve and tank physics. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts:925-935` (`dairyTankTick`) | source-verified | Every tick applies tank temperature. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified | Tank/cooler records bounded. |
| Observation | `src/farmbench/engine/observe-views.ts:1426` | source-verified | Cooler capacity and dump share visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` | source-verified | Component/SCC multiplier at milk settlement. |

## Positive path

With a working cooler, `dailyMilkKg` and Wood's curve produce component-priced milk; `set_milking`/parlor gating and `dry_off` use persisted lactation state.

## Negative / guard path

`COOLER_DEFAULT_CAPACITY_C_PER_TICK = TANK_TEMP_RECOVERY_PER_TICK_C = 1.5` (`dairy-operations.ts:92,157`), and `service_cooler` installs exactly that value. At 35 °C ambient the passive gain exceeds 1.5 °C/tick, so the paid service cannot hold 3 °C: warm-tank dumps persist with no higher-capacity tool available.

## Findings

- COW-01 (High): cold-chain capacity ceiling — [findings-and-fixes.md](findings-and-fixes.md).
- COW-02 (High): no lactating acquisition class — [findings-and-fixes.md](findings-and-fixes.md).
