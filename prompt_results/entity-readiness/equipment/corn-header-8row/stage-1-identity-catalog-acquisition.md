# Stage 1 — Identity, catalog and acquisition

This stage asks whether `corn_header_8row` resolves as one unambiguous 6.1 m combine header, whether its three catalog prices are distinct concepts, and whether a 7-day lead produces a dated, queued delivery that debits cash once. Evidence is `source-verified` from current `src/` and `committed-artifact` for catalog JSON; runtime is **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_field`, `configure_machine`, `buy_machine`, `get_machinery_status` are single registered entries; no placeholder/shadow for these names. |
| Reachable | Pass | `availableToolsForState` filters by phase and domain; machinery tools are `M/A/E` and not livestock-gated. |
| Executed | Pass | `buy_machine` → `applyEffects` + `buyMachine`; duplicate `machineId` rejected with `DUPLICATE_MACHINE`. |
| Effective | Partial | Acquisition persists a dated `availableDay`/`availableYearIndex`; the published resale value is not the persisted value. |
| Observable + recoverable | Partial | Result carries `delivered`, `queuePosition`, `leadTimeDays`; `get_machinery_status` reads machine state. |
| Settled + durable | Pass | One balanced `equipment`/`cash` posting; `recordPurchaseBasis`; NAV sums machine resale. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; economics not measured. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| One header entry, correct identity | `get_machinery_status` (no args) | `machineryToolEntries`, one name | status projection | none | machinery tick reads fleet | `catalog.equipment.machines` | machine list incl. `headerId` | NAV sums resale | `catalog/data/equipment.json:692-716`; `catalog/equipment.ts#parseEquipmentCatalog:164-197` | source-verified / committed-artifact |
| Distinct price fields | `buy_machine` accepts `used:boolean`, `financed:boolean`, `machineId?` | generated closed schema, `M/A/E` | `registry/machinery.ts#invoke` | `costCents` from `purchase_price_cents` or `used_price_cents`; finance loan option | — | `purchaseCostCents`, `fullConditionValueCents` | result echoes `used`, `financing` | one `equipment`/`cash` post | `equipment.json:706-708`; `registry/machinery.ts:333-354, 364-424, 463-504` | source-verified |
| 7-day queued delivery | same | same | `equipmentLeadTimeDays(equipment)` | `availableOrdinal = dayOrdinal(now) + 7` → `availableYearIndex`, `availableDay` | `machineDelivered` gate at activation; `applyDeliveryNotices` at Night | `leadTimeDays`, `orderedDay`, `availableDay` | `delivered:false`, `queuePosition` | — | `engine/machinery.ts#equipmentLeadTimeDays:348-365`, `#machineDelivered:390-398`; `registry/machinery.ts:425-461`; `machinery-system.ts:312-314` | source-verified |
| Starting condition/resale | `get_machinery_status` | — | opening fleet mapper | `condition=60`, `resale=252000` (derived) | — | persisted in fleet | status shows condition/resale quote | machinery NAV bucket | `equipment.json:913-916`; `scenario.ts:42,346-372`; `scoring.ts:461-462` | source-verified |

## Full trace

1. **Public tool / schema.** `buy_machine` is registered in `tools/registry/machinery.ts#machineryToolEntries` (domain `machinery`, phase `M/A/E`, generated closed input schema via `tools/registry.ts:392-427`); it reads `equipmentId`, `used`, `financed`, `machineId`, factory `options`. `harvest_field` and `configure_machine` accept `headerId` / `header_id` / `header` aliases (`tools/registry-work-order-harvest.ts:110-111`, `tools/registry/machinery-configure.ts:61-62`).
2. **Registration / availability predicate.** `TOOL_REGISTRY` assembles once with duplicate-name assertion (`tools/registry.ts:380-441`); `providerVisibleTools` hides only placeholders (`:520-522`); `availableToolsForState` applies phase and `prerequisite` (`:498-517`); `isToolAvailableInPhase` (`registry-types.ts:118`).
3. **Dispatcher.** `invokeToolCore` enforces round budget, arg bytes, phase, capability, schema validation (`runner/dispatcher.ts:881-1180`) before the handler; `validateToolArgs` uses the project schema; `normalizeToolArgKeys` maps snake_case aliases (`registry-types.ts:206,276`).
4. **Handler.** `registry/machinery.ts#invoke` reads the catalog entry, checks `USED_UNAVAILABLE`, `DUPLICATE_MACHINE`, loan limits, `INSUFFICIENT_CASH`, then posts and calls `buyMachine` with `cashAlreadyPosted:true` (`:333-504`).
5. **Engine mutation.** `equipment-acquisition.ts#buyMachine:17-44` appends a uniquely-identified machine and records purchase basis; lead-time stamping at `registry/machinery.ts:425-461`; `dayOrdinal`/`machineAvailableOrdinal` (`machinery.ts:368-398`).
6. **Scheduler / Night.** `machineDelivered` blocks early binding (`scheduler/machine-capability.ts:93-104`, `registry-work-order-activation.ts:129-141`); `applyDeliveryNotices` runs at Night (`machinery-system.ts:312-314`).
7. **Persisted state + invariants.** `assertStateInvariants` enforces unique machine ids (`state/invariants.ts:795-796,842`) and non-negative money; `assertNoCatalogReferences` keeps catalog objects out of state.
8. **Observation / alert.** `get_machinery_status` and `buildObservation` expose fleet condition, service hours, resale quote and delivery notices (`observe-views.ts:846-855,1013-1044`).
9. **Ledger / NAV settlement.** One balanced `equipment`/`cash` posting (`registry/machinery.ts:463-480`); `scoreFarmRun` machinery bucket sums `resaleValueCents` (`scoring.ts:461-462`).
10. **Evidence class.** All claims above are `source-verified`; catalog numbers are `committed-artifact`; no `runtime-probed` claim is made.

## Finding links

F-01 (published 700000¢ resale ≠ persisted 252000¢), F-09 (lease is monthly, not daily hire). See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**
