# Stage 2 — Acquisition

## Intent and design citations

`lat.md/machinery-labor.md#Inputs and upkeep`, `#Machinery wear`, `#Acquisition and auctions`, and `#Contractor capacity` define input orders, machine ownership/lease costs, and custom-work capacity. `lat.md/tool-catalog.md#Machinery and labor` and `#Markets and logistics` define the exposed groups.

## End-to-end trace

| Dimension | Status | Current evidence |
|---|---|---|
| Public schema / registration | Works | `order_input`, `buy_machine`, `lease_machine`, `get_contractor_market`, `hire_contractor`, and `cancel_contractor_booking` are registered in `src/farmbench/tools/registry/inputs.ts` and `registry/machinery.ts`. Common fallback schemas expose product, quantity, equipment, machine, and contractor arguments (`src/farmbench/tools/input-schema-fallbacks.ts:346`). |
| Availability | Works for solo inputs/machines | No employed-worker predicate gates inputs or machinery. Contractor work is gated by `externalLaborAllowed`; delegation tools and `assign_task` are the only employed-worker-gated groups (`registry/delegation.ts`; `registry/labor.ts:681`). |
| Dispatcher route | Works | Inputs/machinery invoke their registered handlers. With external labor disabled, the dispatcher returns the specific `EXTERNAL_LABOR_DISABLED` code (`src/farmbench/runner/dispatcher.ts:968`; `src/farmbench/tools/tool-codes.ts:88`). Prior NEW-4 is FIXED. |
| State mutation | Works for inputs/machines | `order_input` posts prepaid expense/cash and schedules delivery; `deliverDueInputOrders` converts prepaid to inventory on the due morning (`src/farmbench/engine/input-market.ts:754`, `:906`). `buy_machine` posts equipment/cash and appends a machine; `lease_machine` posts month one and schedules eleven payments (`src/farmbench/tools/registry/machinery.ts:463`, `:741`). |
| Scheduler / capacity | Partial | `capacityResourcesForState` counts every serviceable fleet record as a machine (`src/farmbench/engine/scheduler/capacity.ts:86`), including headers and implements. Solo crew still limits concurrent work to one, but reported machine slots are not usable power-unit slots. See F02. |
| Night settlement | Works | Input delivery runs in the market system's morning branch (`src/farmbench/engine/market-system.ts:611`). Machinery lease payments settle and are removed at Night (`src/farmbench/engine/finance/obligations-night.ts:335`). |
| Observation | Partial | `pendingInputs`, machinery status, contractor market/bookings, and lead times are visible. Contractor bookings appear in the payable wall even though their settlement function has no production caller. |
| Invariants | Works | Machine IDs, scheduled input records, ledger balance, and state invariants are checked at tick/read boundaries. `assertScheduledItems` validates input deliveries (`src/farmbench/engine/state/invariants-extra.ts:613`). |
| Economics | Partial | Catalog prices, used basis, lease payments, fuel, and repair quotes are state-derived. Contractor paths can charge without equivalent work, and machine binding can select the wrong fuel/wear basis. See F02/F10/F17. |
| 365-day feasibility | Works for solo acquisition | The shipped driver needs no purchase or lease; the opening fleet includes tractors, planter, combine, headers, truck, sprayer, and tillage tools (`src/farmbench/catalog/data/equipment.json:881`). |

## What works

- Input ordering is a real cash-to-prepaid-to-inventory lifecycle with due dates, partial fills, cancellation refunds, and observable pending orders.
- Machine purchase and lease are real state mutations with catalog pricing, delivery lead times, and Night payment settlement.
- The external-labor boundary is enforceable: `runConfig.allowExternalLabor:false` hides and rejects `hire_worker`, `hire_contractor`, `assign_task`, and `delegate_work_order` with `EXTERNAL_LABOR_DISABLED`.
- No solo-required acquisition tool depends on `state.labour?.workers.some(worker => worker.employed)`.

## Contractor boundary

The strict persona must not use `hire_contractor`; source nevertheless exposes it by default. Setting `allowExternalLabor:false` is the correct harness-level boundary. With the default configuration, the tool is reachable but only partially functional:

- The legacy `{acres, rateCentsPerAcre}` branch charges cash and creates no order, schedule, or field effect (`src/farmbench/tools/registry/machinery.ts:900`).
- Immediate `combine_harvest` and `till` apply real completion effects; immediate `hauling`, `trucking`, `baling`, `plant`, and `drill` only record a completed order (`machinery.ts:1236`).
- Immediate `spraying` is **safely rejected** with `ENABLING_TOOL_REQUIRED` (`machinery.ts:974`). The incomplete prior v5 claim that it silently succeeds is stale and is not carried forward.
- Future bookings are stored as `contractor_booking` scheduled items (`machinery.ts:1149`). `settleDueContractorBookings` exists (`src/farmbench/engine/coop-system.ts:402`) but has no production caller and is absent from `createFinanceSystem`; the item is neither charged nor executed at its due Night.
- Immediate contractor work applies fuel and wear to the owner's first serviceable machine (`machinery.ts:1330`), not to contractor equipment.

## Broken or missing

### F02 — High — fleet slots and machine capability are not physical

`capacityResourcesForState` counts headers, planters, and tillage implements as machine slots. `activateOperationWorkOrder` enforces bound-machine capability only for spray/harvest, and even there accepts an incapable bound machine when *some* owned machine has the capability (`src/farmbench/tools/registry-work-order-activation.ts:561`). Other operations allow a generic tractor/implement chain without proving the implement is attached. Queued dispatch selects any free machine with no capability check (`src/farmbench/engine/scheduler/index.ts:701`).

The shipped driver selects `run.state.machinery.machines[0]` (`src/farmbench/runner/scripted.ts:217`), which is the utility tractor in the opening fleet, and passes it to `harvest_field` (`scripted.ts:628`). Current activation permits this because the fleet also owns a combine. Fuel and wear then use the tractor's 7 L/h catalog rate rather than the combine's 32 L/h (`src/farmbench/catalog/data/equipment.json:15`, `:204`; `src/farmbench/engine/machinery-system.ts:431`).

### F10 — Medium — contractor acquisition contains dead/no-op paths

See the boundary trace above. The exact fixes are to remove or reject the legacy cash sink, reject unsupported immediate services, persist complete effect inputs on future bookings, call the existing settler from the canonical Night pipeline, and never charge contractor fuel/wear to an owner machine.

### F17 — Medium — starting annual rent is reduced by an unexplained `0.12`

The catalog publishes 22,500¢/acre/year for 40 acres (`src/farmbench/catalog/data/parcels.json:14`). `buildStartingState` computes `annualRentCents = perAcre * acres * 0.12` (`src/farmbench/engine/scenario.ts:319`), producing 108,000¢ instead of 900,000¢. The lease installer amounts are 54,000¢ each. This is a direct fixed-cost calibration defect unless an external source explicitly justifies the factor.

## Exact fix direction

- Classify fleet records as power units, self-propelled machines, and attachments; derive slots and operation capability from that classification.
- Centralize `machineCanPerform(order, machine, fleet)` and invoke it from activation, auto-binding, queued dispatch, and resume.
- Make contractor paths all-or-nothing: real effect plus cash, or explicit `NOT_SIMULATED`/validation rejection with no charge.
- Wire `settleDueContractorBookings` into Night with complete persisted spray/plant inputs, or remove future booking exposure until it is functional.
- Replace the rent factor with the catalog annual product, or document and source the intended adjustment.

## Stage verdict

**PARTIAL.** Solo input and machine acquisition are functional and settle correctly. The contractor boundary is enforceable but contains material dead paths, and fleet/capability accounting plus starting rent distort the economics of the solo year.
