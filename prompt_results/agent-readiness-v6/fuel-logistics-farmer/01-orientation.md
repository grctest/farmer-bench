# 82 / Stage 1 — Orientation

Tools: `get_machinery_status`, `get_input_market`, `get_supply_shocks`,
`get_action_capacity`, `get_observation`. All five registrations exist
(**source-verified**, grep: `tools/registry/machinery.ts:632`,
`tools/registry/markets.ts:1677`, `tools/registry/advanced-systems.ts:300`,
`tools/registry/scheduler.ts:188`, `tools/registry/observe.ts:314`).

## Evidence matrix

| Gate | Trace (symbol → file) | Evidence | Verdict |
|---|---|---|---|
| Exposed | `TOOL_REGISTRY` unique-name assert `tools/registry.ts:640-650`; `providerVisibleTools` = non-placeholder `:771-773`; `exportToolSchemas` `:837-900` | source-verified | Pass |
| Reachable | `availableToolsForState` phase+`available`+prerequisite filter `tools/registry.ts:745-764` | source-verified | Pass |
| Observable | `buildObservation` fuel block `engine/observe.ts:229-256`: `yardDieselL`, per-machine `usableFuelL`/`lowReserve`, `quoteCentsPerL`, `enablingTool:'refuel'`; logistics `pendingInputs` count `:288-299` | source-verified | Partial — see defects |
| Recoverable | `FUEL_RESERVE_LOW` notices `engine/machinery-system.ts:2248-2277` (`applyFuelReserveNotices`), `lowFuelReserveObservation` `engine/machinery.ts:1375-1391` | source-verified | Pass |

## Defects in this stage

1. **Quote parity (Medium, F5).** `buildObservation` calls
   `dieselQuoteCentsPerL({yearIndex, day, supplyShocks, market})` with **no
   `catalogProduct`** (`engine/observe.ts:249-254`), so the published quote
   always uses the 120c/L fallback base. The `refuel` handler passes the
   catalog diesel product (`tools/registry/machinery-logistics.ts:790-798`).
   When the catalog base ≠ 120 the agent is shown a different price than it
   will be charged. **Source-verified.**
2. **Pending litres hidden (Low, part of F5).** The fuel block shows yard
   litres on hand only; inbound litres/due day appear only as a count inside
   `logistics.pendingInputs` (kinds `input_order`/`fuel_delivery` mixed).
   The agent cannot compute "usable above reserve at window start" for
   tomorrow without a second read.
3. **Regime-only visibility.** Per-machine reserve rows are filtered to
   `fuelTankL !== undefined` (`engine/observe.ts:230`). Machines that never
   entered the fuel regime are invisible here — see F4 (Stage 5).

## Stage verdict: Partial

Tanks, usable-above-reserve, yard lots, and low-reserve alerts are visible
before a window for regime machines; the published quote can disagree with
the charged quote, and inbound fuel is not quantified in the fuel block.
