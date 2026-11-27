# Stage 2 — Slice inventory

## Question

Enumerate every `Observation` field and compare it with the actionable state fields that exist in `FarmState`. Which actionable state reaches the agent view, and which never appears?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` projects fields, herds, owner work capability, a 14-day payable/cash-runway view, work orders, alerts, deadlines, notices, postings and the previous-day result into one `Observation`, plus a bounded `opportunities` list. `lat.md/state-model.md#Core and extensions` says `FarmCore` holds finance, land, machinery, structures, inventory, fields, livestock, apiary, programs and scheduling state. `lat.md/state-seams.md#Herds, community, and compliance` and the domain docs list the optional seams. The audit deliberately assumes none of this reaches the agent until a live caller is traced.

## What works

`src/farmbench/engine/observe.ts#Observation:444-612` is a broad, typed projection. Seed-1 probe1 returned 31 observation keys (32 with `rumours` from the observe tool): clock/date, `cashCents`, `opportunities`, `domains`, `capacity`, `allowExternalLabor`, `rounds` (when supplied), `crewHired`, `crewHint`, `fieldCount`, `workOrderCount`, `noticeCount`, `notices`, `workOrderIds`, `cashFlow`, `pendingInputs`, `finance` (incl. `navCents`), `fields`, `herds`, optional `apiary`/`ponds`/`coop`/`reputation`/`marketReport`/`diversified`/`contractor`, `readiness`, optional `reviewBacklog`/`owner`/`valueAdded`/`tax`/`protected`/`postharvest`/`transplants`, `workOrders`, `alerts`, `deadlines`, optional `yesterday`, and `activity`.

The four slices the brief suspected were dropped are all present and populated on a seeded run: `readiness` (probe2 crew len 1 after `hire_worker`, herdCare len 1), `pendingInputs` (probe2 order len 1 after `order_input`), `cashFlow` (probe1 `payableCents:54000`), and `domains` (probe1 `[farm,livestock,machinery,storage]`). Probe4b confirmed all five slices in **1460/1460** observations.

## What is broken or missing for an AI agent

Comparing `FarmCore` (`src/farmbench/engine/state/types.ts#FarmCore:358-377`) with the returned keys, these actionable state fields have **no observation slice** on a seeded run:

- `inventory` (`FarmCore.inventory`) — no `inventory`/`lots` key in probe1's 31 keys; the agent must call `get_inventory` (`src/farmbench/tools/registry/observe.ts:333`).
- `structures` and `land.parcels` — no `storage`/`parcel` key, even though `domains` names `storage` (see [stage 5](05-domain-slices.md)).
- `machinery.machines` — only `capacity.machineSlots` is projected; condition, fuel and breakdown state are absent from the observation.
- `programs`, `insurance`, `leases`, `safety`, `water`, `labour` details — projected only via selected `deadlines`, `alerts` or `readiness.crew`, not as first-class slices.

`Observation.readiness.crew` exposes role, skill, fatigue, certifications, manager, morale, performance, spend limit and qualified operations; `Observation.readiness.herdCare` exposes only `herdId`, `due`, `neglected`, `withdrawalTicks`, `housingHeadroom` — it has no field for the feed/water reserve values that actually triggered inclusion (see [stage 3](03-readiness-visibility.md)). `Observation.pendingInputs` has no `enablingTool`; `Observation.cashFlow` has no tool pointer (see [stage 4](04-pending-inputs-and-cash-flow.md)).

## Fix

1. Add an additive `inventory` slice to `src/farmbench/engine/observe.ts#buildObservation` with lot ids, product, quantity and grade, plus an `enablingTool` such as `sell_spot`/`manage_storage`, so a text-only agent can see saleable stock without a separate call.
2. Add a `storage` slice derived from `state.structures` (counts, condition) and a compact `machinery` slice derived from `state.machinery.machines` (condition, fuel, grounded flag), matching the active domains from `src/farmbench/engine/active-domains.ts#activeDomains`.
3. Keep the projection additive and seam-gated (absent keys stay canonically omitted) so standard-run hashes and the provider prompt budget are unchanged.

## Evidence citations

`src/farmbench/engine/observe.ts#Observation:444-612`, `#buildObservation:667`; `src/farmbench/engine/state/types.ts#FarmCore:358-377`; `src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274`, `#get_inventory:333`; seed-1 probe fields `observationKeys`, `has`, `domains`, `readinessKeys`, `cashFlow`, `opportunitiesLen`; probe4b `slicePresent`.
