# Stage 1 — Orientation

Question: does the agent see which machines are idle and their lay-up state?

## Design intent

`lat.md/tool-catalog.md#Machinery and labor` lists `get_machinery_status` at order 43; `lat.md/machinery-labor.md#Acquisition and auctions` says lay-up is a stored seam.

## What works (source-verified)

- `src/farmbench/engine/observe.ts#buildObservation` publishes `infrastructure.machines[]` with `laidUp`, `layUpStructureId`, `freezing`, `coldStartRiskPct`, `condition`, `grounded`, `available` and optional `enablingTool` (`:1942-1954`). `src/farmbench/engine/observe-views.ts:1524-1529` stamps `coldStartRiskPct`, `laidUp`, `freezing` and `mudWorkHours`.
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` exposes `get_machinery_status` (phase `*`, order 43) with machine condition/fuel fields (`:777-804`).
- Busy/idle is inferable from `workOrders` (the Night helper checks active/reserved orders before storing, `machinery-system.ts:1557-1562`) and `get_work_orders` is a paged observe tool (`lat.md/tool-catalog.md#Observation and memory`).

## What is broken / missing for an AI agent

- There is no `idle` boolean on the machine status row; an agent must cross-reference work orders to learn whether a machine is storable, and the public `lay_up_machine` handler does **not** check active orders (unlike the private Night helper at `machinery-system.ts:1557-1562`). A machine can be laid up while an order is bound to it.
- `layUpThroughYearIndex` is stored (`machinery-logistics.ts:1255`) but not published in status, so the agent cannot see when protection expires.

## How to fix

- Add `idle`, `layUpYearIndex` and `layUpThroughYearIndex` to `infrastructure.machines[]` and mirror the Night helper's busy-order guard in `lay_up_machine`.
