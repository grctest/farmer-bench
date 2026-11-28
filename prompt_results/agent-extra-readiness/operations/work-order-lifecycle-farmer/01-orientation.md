# 1. Orientation — status and operations visible

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Work orders` — a work order tracks operation, field/zone, progress, status and resume conditions; `lat.md/tools.md#Observations` — work orders reach the agent via `buildObservation`.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts#buildObservation` projects `workOrders` and `workOrderIds`; `src/farmbench/tools/registry.ts#availableToolsForState` gates work-order tools by phase/state; `src/farmbench/tools/input-schema-fallbacks.ts` publishes argument keys for native callers.

## What works

The agent can see each order's status and the work-order tool surface before acting.

## What is broken / missing

No orientation defect for this lens.

## Fix

None for this stage.
