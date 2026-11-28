# 4. Order creation — seed neutral

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Work orders` — a work order tracks intent, progress and status; `lat.md/tool-domains.md#Work-order tools` — creation vs activation handlers.

## Evidence

- **source-verified** — `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` builds a `proposed` order without inventory or cash posting; the charge gate `isBoundWorkOrder:93-97` requires `code === 'OK'` and status `active`/`reserved` before any consumption.

## What works

Creating a planting/crop order registers intent only; no seed is deducted at creation.

## What is broken / missing

No creation-stage defect.

## Fix

None for this stage.
