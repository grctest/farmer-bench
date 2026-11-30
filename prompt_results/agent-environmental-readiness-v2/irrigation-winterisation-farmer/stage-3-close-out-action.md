# Stage 3 — Close-out action

Question: can the agent actually winterise and mutate the system state?

## Design intent

`lat.md/machinery-labor.md` and `lat.md/tool-domains.md` describe service actions and the water tool group.

## What works (source-verified)

- `winterise_irrigation` → `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:1859`) → `applyWinteriseCompletion` (`water-rights.ts:841`) writes the winterised stamp and is charged. A no-machine path exists. The tool is exposed with a schema fallback.

## What is broken / missing for an AI agent

- **Medium finding:** `water-operations.ts#servicePivot` (`:504-538`) only charges `PIVOT_SERVICE_COST_CENTS` (6,000) and raises `pivotUniformityPct` by 8 (`:30`, `:41`). It never writes `winterisedYearIndex`/`winterisedDay`. The prompt's own "close-out = servicePivot" framing therefore misleads: the agent pays and still bursts.

## How to fix

Add a `winterise` action to `waterOpsToolEntries` that delegates to `createWinteriseIrrigationWorkOrder`, or amend the `manage_water_ops` description to say plainly that `servicePivot` does not winterise.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `winterise_irrigation` → `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:1859`) → `applyWinteriseCompletion` (`water-rights.ts:841`) writes the winterised stamp and is charged. A no-machine path exists. The tool is exposed with a schema fallback. Governing symbols re-verified in `src/`: `fieldInfrastructureServiceFactor`, `dailyWeather`, `weatherYearFor`. Leading caveat: [Medium] `servicePivot` still does not winterise and no paired priced lens exists.
