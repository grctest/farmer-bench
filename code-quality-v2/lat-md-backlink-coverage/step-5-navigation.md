# Step 5 — Navigation (prompt §3.5)

Add or update `lat.md/navigation.md` entries so a future agent can reach the newly documented subsystem from a task description. Proposed text only; navigation.md was not edited.

## Current state (read directly)

`lat.md/navigation.md` has 7 task sections and 10 source links:

| Section | Anchors linked |
|---|---|
| Simulation and state | `facade.ts#endPhase`, `tick.ts#runTick` |
| Tools and agent behavior | `registry.ts#TOOL_REGISTRY`, `dispatcher.ts#invokeTool` |
| Scoring, seasons, and validity | `scoring.ts#scoreFarmRun`, `orchestration.ts#orchestrateSeason` |
| Domain systems | none (only doc links) |
| Persistence and providers | `run-store.ts#openRunStore`, `session.ts#runProviderDay` |
| Data and configuration | `loader.ts#loadCatalogBundle`, `run-config.ts#resolveRunConfig` |

Grep for the 30 zero-backlink modules in navigation.md returned no hits for `calibrated-finance`, `calibrated-livestock`, `calibrated-weather`, `infrastructure-assets`, `power-system`, `owner-lifecycle`, `parcel-transfers`, `animal-enterprises`, `crew-morale`, `observe-alerts`, `weather-compound-disasters`, `lifecycle-drivers-environmental`, `validity/production-verifiers`, or `validity/publish-gate`.

## Effect

A task mentioning calibration, infrastructure failure, grid power, owner exposure/lifecycle, alert deadlines, or production verifiers has no entry point from the documented navigation surface — exactly the failure the prompt's step 5 exists to prevent. All proposed targets below were confirmed to exist as declarations.

## Proposed additions (text only)

In **Simulation and state** (after line 11), add:

> For calibrated weather/finance/livestock constants and owner lifecycle, read `lat.md/weather.md`, `lat.md/land-water.md`, and `lat.md/community-welfare.md`, then open [[src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR]], [[src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND]], [[src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR]], and [[src/farmbench/engine/owner-lifecycle.ts#ownerLifecycleOf]].

In **Tools and agent behavior** (after line 17), add:

> For infrastructure/power tools and grid registry groups, open [[src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight]], [[src/farmbench/engine/power-system.ts#advancePowerNight]], and [[src/farmbench/tools/registry/grid.ts]].

In **Scoring, seasons, and validity** (after line 23), add:

> Production-side verifiers and the publication gate live in [[src/farmbench/validity/production-verifiers.ts]] and [[src/farmbench/validity/publish-gate.ts]].

In **Domain systems** (after line 29), add:

> Failure/seam details are in [[src/farmbench/engine/parcel-transfers.ts]], [[src/farmbench/engine/animal-enterprises.ts]], [[src/farmbench/engine/crop-plan.ts]], and [[src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters]].

In **Persistence and providers** (after line 35), add:

> Alert deadlines and lifecycle drivers are in [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]] and [[src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver]].

Verification of each target: see step 1 declaration table and step 2 symbol list. No new section is needed; the linked docs (`weather`, `land-water`, `community-welfare`, `tools`, `validity`, `events-markets`) already describe these subsystems.
