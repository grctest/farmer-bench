# Stage 1 — Orientation

**Stage verdict: Partially functional.** All five orientation tools exist, are registered once, are provider-visible, and disclose machine tanks, usable fuel above reserve, yard diesel lots, the quote and bulk tiers, queue counts and shock context. Two gaps: pending fuel delivery *details* (litres, due day, lot id) are not exposed by any public read tool, and the observation's diesel quote omits the catalog product while the refuel handler includes it.

## Trace

| Gate | Current implementation | Exact source symbol | Class |
|---|---|---|---|
| Public tool / schema | `get_machinery_status` (phase `*`, domain `machinery`, order 43); generated schema; read-only by name convention | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Public tool | `get_inventory` (phase `*`, order 2, `cursor`/`limit` ≤ 200) returns full diesel lots including `fuelGrade`, `storageStructureId`, `quantity`, `valueCents` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| Public tool | `get_supply_shocks` (phase `*`, order 118, `readOnly: true`) exposes active shocks, rationing % and price multipliers for a category/product | `src/farmbench/tools/registry/advanced-systems.ts#supplyShocksTool`, `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext` | source-verified |
| Public tool | `get_input_market` (phase `*`, order 74) exposes diesel quote context, live stock, ETAs, bulk tiers and `activeShocks` | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` | source-verified |
| Public tool | `get_action_capacity` (phase `*`, order 9) exposes phase window hours, reserves, queued/paused/active order counts | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified |
| Observation | `buildObservation` publishes `fuel.yardDieselL`, `fuel.yardCapacityL`, per-machine `fuelL`/`reserveL`/`usableFuelL`/`lowReserve`/`alertCode`, quote, fee, pump premium, bulk tiers, and `logistics.pendingInputs` | `src/farmbench/engine/observe.ts#buildObservation` (~266–345) | source-verified |
| Machine reserve read | `lowFuelReserveObservation` computes usable litres above the 5 L floor and `FUEL_RESERVE_LOW` | `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`, `#FUEL_RESERVE_LOW_ALERT_CODE` | source-verified |
| Registration / availability | Exactly one registry entry per tool; `TOOL_REGISTRY` asserts name uniqueness; `providerVisibleTools` filters placeholders/agentSafe; `availableToolsForState` filters phase/domain | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` | source-verified |
| Dispatcher validation | `normalizeToolArgKeys` mirrors snake_case aliases; `validateToolArgs` compiles the declared/generated schema; phase lock and idempotency precede the handler | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |
| Persisted state | Opening scenario carries 1,000 L `L-001` summer/clean diesel and machines at full `fuelTankL` | `src/farmbench/engine/scenario.ts#OPENING_DIESEL_LOT`, (~612) | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Machine tank, capacity, usable litres, low-reserve flag and cold risk are published by `get_machinery_status` | source-verified | `src/farmbench/tools/registry/machinery.ts` (~727–759) |
| Yard diesel lots with grade are readable via `get_inventory` | source-verified | `src/farmbench/tools/registry/observe.ts` (~421–443) |
| `quoteCentsPerL` in observation omits `catalogProduct`, unlike the refuel handler | source-verified | `src/farmbench/engine/observe.ts` (~287–292) vs `machinery-logistics.ts` (~845–853) |
| Pending deliveries are visible only as a count in observation, with `enablingTool: 'schedule_delivery'` | source-verified | `src/farmbench/engine/observe.ts` (~341–344) |
| No public read tool exposes pending fuel litres/due day/lot id | source-verified | grep of `src/farmbench/tools` for `kind === 'fuel_delivery'`; only internal helpers in `machinery-logistics.ts#pendingFuelLitres` and a sale precondition in `structures.ts` |
| Shock context published by `get_supply_shocks` describes rationing as applying to fuel burn | source-verified (and contradicted in stage 6) | `src/farmbench/tools/registry/advanced-systems.ts` (~360–362) |
| Five orientation tools are reachable at opening with no hidden prerequisite | source-verified | `availableToolsForState` has no prerequisite for these names |

## Open findings touching this stage

- **FL-08 (Low)** — observation quote omits catalog product; pending-fuel enabling tool is mislabelled.
- **FL-06 (Medium)** — no enforceable yard reserve floor is disclosed or enforced; the persona's "never breach reserve" objective has no yard-side meaning.

## Verdict

Exposed, reachable, observable: **pass**. Disclosure completeness: **partial** (pending delivery details and catalog-parity quote). No economic claim is made.
