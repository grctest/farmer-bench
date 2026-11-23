# Stage 4 — Capacity purchase

## Question

Do `buy_machine`, `hire_worker`, and `hire_contractor` perform real state mutations and settlement, and does the mutation become visible to the capacity computation?

## Intended contract (docs)

`lat.md/machinery-labor.md#Acquisition and auctions:39-41` says `buyMachine` moves ownership; `#Machinery wear:9-11` says machines accumulate condition and wear. `lat.md/machinery-labor.md#Hiring, morale, and comp:25-29` describes hiring and onboarding; `#Labor:19-23` says a fresh farm gets a `crewHint` pointing at `hire_worker`. `lat.md/scheduler.md#Crew capacity caveat:65-67` promises that hiring or buying kit raises binding capacity. `lat.md/machinery-labor.md#Contractor capacity:43-47` describes priced, capacity-bounded custom work.

## What works

- `buy_machine` is live and settled: the `--seed 1` probe bought a used `utility_tractor_75` through `invokeTool`, got `code: OK`, fleet size 10→11, and cash −1,470,000 (the catalog used price). The new machine was serviceable, so `get_action_capacity` and `capacityResourcesForState` both rose to `machines: 11`.
- `hire_worker` is live and settled: probe `code: OK`, employed 0→1, cash −6,250 (hire cost), crew 1→2 in the same session and in a fresh session, and `Observation.capacity.crewSlots` became 2. Two hires produced crew 3.
- `hire_contractor` is live for custom work: probe `get_contractor_market` OK and `hire_contractor service=till acres=5` OK with cost 1,295 and one new work order (the completed contractor order), so it is not notice-only.
- All three purchases are reachable through the phase-gated dispatcher (`buy_machine`/`hire_worker`/`hire_contractor` register phase `M/A/E`) and their arguments validate through the fallback schema inventory (stage 1).

## What is broken or missing for an AI agent

- **A contractor booking does not rebind dispatch slots.** The contractor probe showed `crew`, `machines`, `trucks` and `capacityResourcesForState` all unchanged (1/10/1) after a successful booking; `bookContractor` only creates a `scheduled` payable (`src/farmbench/tools/registry/machinery.ts:1067-1082`) that `src/farmbench/engine/finance/obligations-night.ts:47` settles, plus a completed work order. The doc promise "hiring crew or contractors contribute capacity" is true only for employed hands.
- **Buying a machine cannot raise throughput while crew is the binding constraint.** The throughput probe's `bought-1-machine` arm raised the machine slot 10→11 but still activated only 1 of 3 orders (the other two returned `OPERATOR_BUSY`), matching baseline. An agent that reads the larger machine number and expects more orders to dispatch will be disappointed; the binding constraint is `min(machines, crew)` at `index.ts#runScheduler:326-332`.
- Buying a second truck is a genuine dead-end for capacity: it adds a fleet machine (`M-11`, `equipmentId grain_truck_second`) but the `trucks` slot stays 1 (stage 6).

## Fix

1. Either feed active contractor bookings into `capacityResourcesForState` for the booked week, or rewrite `lat.md/machinery-labor.md#Contractor capacity` and the `hire_contractor` description to state that contractors are a separate priced pool that does not add scheduler slots.
2. Have `get_action_capacity` name the binding constraint explicitly (e.g. `bindingConstraint: 'crew' | 'machines' | 'trucks'`) so an agent buys the resource that can actually raise throughput.
3. Fix the truck derivation in stage 6; add a regression that buying a truck raises the `trucks` slot.

## Evidence citations

`src/farmbench/tools/registry/machinery.ts#buy_machine:225-282,#hire_contractor:806-1108`; `src/farmbench/tools/registry/labor.ts#hire_worker:75-149`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55-78`; `src/farmbench/engine/scheduler/index.ts#runScheduler:326-332`; `src/farmbench/engine/finance/obligations-night.ts:47`; `src/farmbench/engine/contractor-capacity.ts#bookContractor:265-318`; `--seed 1` probe fields `buyMachine`, `hireWorker`, `contractor`, `throughput.boughtMachine`, `truck`.
