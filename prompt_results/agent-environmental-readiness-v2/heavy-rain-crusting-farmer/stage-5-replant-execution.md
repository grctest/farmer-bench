# Stage 5 — Replant execution

A replant must be bookable through a work order, charge a second seed and labor cost, and open a fresh stand.

## What works
`src/farmbench/tools/registry-work-order-planting.ts:592-593` treats `stage === 'failed'` **or** `replantRecommended === true` as replantable, so a crust-thinned stand is not blocked; the `REPLANT_REQUIRED` economics path at `:611` still applies and a fresh pass carries `replant: true`. `crop-operations.ts#applyPlantCompletion` charges seed and labor and creates a new stand with its own window effects. `get_replant_advice` returns `enablingTool: 'plant'` (`observability.ts:2514`).

## What is broken or missing for an agent
No separate `replant_field` mutation tool is exposed; the operation is the ordinary `plant` work order gated on stand state. This is functional but must be discovered from tool data rather than a named command.

## Fix
Optionally add a `replant_field` alias that presents the same work-order effect with an explicit crust-replant label; otherwise document the standard path in `lat.md/tool-catalog.md#Field and animals`.

## Evidence
[S] source-verified. The former field-level block and calendar-basis defects are resolved and listed in `findings-and-fixes.md`.

## Renewal (current source)

Stage is functional: `registry-work-order-planting.ts:592-593` accepts `replantRecommended` and the `REPLANT_REQUIRED` economics path charges a second seed; `emergency-response.ts#REPLANT_SEED_UNITS` / `#REPLANT_YIELD_FACTOR` name the replant cost and yield penalty. No named `replant_field` tool exists, but the standard `plant` path is reachable.
