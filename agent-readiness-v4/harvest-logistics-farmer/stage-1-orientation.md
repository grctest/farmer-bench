# Stage 1 — Orientation

The agent must see cart capacity, crew availability and harvest readiness before coordinating.

## Intended behavior

`lat.md/crop-operations#Harvest logistics`, `lat.md/machinery-labor#Contractor capacity` and `lat.md/tool-domains#Schema fallbacks` describe visible carts, crews and capacity.

## What works now (source-verified)

- `manage_harvest` is registered (`src/farmbench/tools/registry/harvest-logistics.ts:20`) and provider-visible; its fallback schema exposes `action`, `orderId`, `cartId`, `cartCapacityBu`, `crewId`, `startDay`, `days`, `fieldId`, `fate` (`src/farmbench/tools/input-schema-fallbacks.ts`). **G-1 working.**
- Cart starvation alerts reach the agent through `buildObservation` (`src/farmbench/engine/observe.ts`). **G-2 working.**
- `get_contractor_market`, `get_action_capacity` and `get_machinery_status` remain reachable.

## What is broken or missing now

- **HL-10:** `get_contractor_market` still shows raw quotes while `hire_contractor`/`get_machinery_status` apply drawdown/reputation adjustments (source-verified).

## Exact fixes

1. Apply the same `contractorContext` in `get_contractor_market` as in `get_machinery_status` (HL-10).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
