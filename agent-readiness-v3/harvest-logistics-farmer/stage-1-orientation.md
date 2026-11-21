# Stage 1 — Orientation

Does an agent see cart capacity, crew availability, and harvest readiness before it commits to a coordinated harvest?

## Intended behavior

The design docs say observation and machinery tools ground the agent before it acts. `lat.md/tool-catalog.md#Observation and memory` and `lat.md/machinery-labor.md#Contractor capacity` describe `get_machinery_status` publishing contractor quotes, `lat.md/scheduler.md#Capacity` says `get_action_capacity` reports the same slots the scheduler binds, and `lat.md/crop-operations.md#Harvest logistics` frames harvest logistics as an optional seam. `lat.md/tools#Observations` says `buildObservation` projects fields, work orders, alerts and deadlines into one view.

## What works now

- `get_field_status` returns each field's `fieldId`, `acres`, `trafficable`, `crop`, `stage`, `cropQuality`, `gddAccrued` and zone data (probe: F-001 40 acres, trafficable, `crop: null` at season start). Once a crop is mature, `stage` and `cropQuality` give the agent harvest-readiness input.
- `get_action_capacity` returns `phase`, `windowHours`, `crewHours`, `availableCrewHours`, `crew`, `machines`, `trucks`, `schedulableMachines`, `workOrders`, `queued` and `active` — verified on seed 1 (`crew: 1`, `machines: 10`, `trucks: 1`, `workOrders: 0`).
- `get_machinery_status` and `get_contractor_market` expose eight weeks of seeded contractor crew-day capacity and quoted rates per service (`src/farmbench/tools/registry/machinery.ts:149`, `:764`). `combine_harvest` week 0 quoted 100% remaining at 3,500¢ base rate on seed 1.
- `get_reputation` publishes the `contractor` counterparty score (neutral 50 at start) alongside other counterparties.
- `manage_harvest action=status` reads the logistics seam (carts, crews, straw fates, alerts) and returns an empty shape on a fresh run.
- Cart starvation alerts reach the agent through `buildObservation` (`src/farmbench/engine/observe.ts:938`) — verified: after a 250 bu cart assignment, `manage_harvest status` listed `harvestlog:CART-WO-001`.

## What is broken or missing now

- **Cart capacity is not an observable farm resource.** `get_action_capacity` and `get_machinery_status` expose no cart field; there is no cart in the catalog or in `FarmState`. `cartId` is an arbitrary caller string and `cartCapacityBu` is chosen by the caller at assignment time (`src/farmbench/engine/harvest-logistics.ts:73`), so the agent cannot "see" a cart fleet to allocate — it invents one. This is the first sign that the grain-cart mechanic is a free-form record rather than a scheduler resource.
- **Harvest readiness is only visible through field stage**, not through a logistics-specific readiness view: there is no published "combine available / cart covered / crew booked" rollup before harvest. The agent must correlate `get_field_status`, `get_action_capacity` and `manage_harvest status` itself.
- **Contractor capacity shown is not the capacity used.** `get_contractor_market` reports raw `contractorWeekQuote` values (`src/farmbench/tools/registry/machinery.ts:771`), while `hire_contractor` quotes against `contractorAdjustedRemainingPct` (booking drawdown plus reputation) (`...machinery.ts:1011`, `:1107`). `get_machinery_status` does show the adjusted figures (`...machinery.ts:160`). The two reads disagree whenever a booking has drawn capacity down (see HL-10).
- These gaps are not blockers — the agent can still reach every logistics action — but they mean orientation does not actually answer "is my combine fed?"

## Exact fixes

1. Add an `availableCartCapacityBu` / `carts` block to `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) fed by a real cart fleet in state (see stage 2 fix), or, if the seam stays advisory, rename the field so agents are not led to believe carts are a capacity resource.
2. Make `get_contractor_market` use `contractorAdjustedRemainingPct(quote, contractorContext(state, service, week))` exactly as `get_machinery_status` does, so both reads match the booking path. Concretely, replace the raw `contractorWeekQuote(seed, service, firstWeek + offset)` call at `src/farmbench/tools/registry/machinery.ts:771` with the adjusted quote used at `...machinery.ts:155-164`.
3. Add a compact `harvestLogistics` view to observation containing field-level `strawFate`, booked crew windows and cart coverage next to field `stage`, so an agent can plan a harvest without cross-referencing three tools.
