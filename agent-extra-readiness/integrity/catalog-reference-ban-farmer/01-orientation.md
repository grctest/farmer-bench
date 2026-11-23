# Stage 1 — Orientation

## Question

Does the agent's observation surface stored catalog ids distinctly from catalog definitions, and can it see the catalog identity it is bound to?

## Intended contract (docs)

`lat.md/state-seams.md#Catalog references:31-35` states that state is forbidden from embedding catalog objects so a catalog edit cannot silently change a stored run; it names `collectObjectReferences`, `sharedCatalogReferences`, and `assertNoCatalogReferences`. `lat.md/tools.md#Observations:19-24` says `buildObservation` projects fields, herds, notices, and work orders without leaking internal state. `lat.md/catalog.md#Catalog bundle:7-11` says the bundle's content hash pins the exact data a run started from.

## What works

- `get_observation` is reachable: `invokeTool(session, 'get_observation')` returns `ok: true`. Its 31 keys are `yearIndex, day, phase, tick, date, cashCents, opportunities, domains, capacity, allowExternalLabor, crewHired, crewHint, fieldCount, workOrderCount, noticeCount, notices, workOrderIds, cashFlow, pendingInputs, finance, fields, herds, reputation, contractor, readiness, tax, workOrders, alerts, deadlines, activity`.
- Stored ids are surfaced as ids. After a successful `plant_field` (`code: OK`, `seedSource: provisional`), `state.fields[0].cropStand.cropId === 'corn'` and `buildObservation` reports `fields[0].crop === { id: 'corn', stage: 'emergence' }` (`src/farmbench/engine/observe.ts#FieldObservation:173-190`, built at `observe.ts:672-684`). No catalog definition name appears anywhere in the serialized observation (`observationMentionsCatalogDefinitionName: false`).
- Catalog definitions are available on a separate read path: `get_crop_guide` is present in the 408 exported tool schemas and returns `gddTarget: 1425` for `corn` plus a code-defined bulletin.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` is live through `src/farmbench/tools/registry.ts`, so the enabling arguments (`field_id`, `crop`, `seed_units`, `machine_id`, `operator`) are visible before the agent acts; the seed-1 probe's `plant_field` call validated and settled.

## What is broken or missing for an AI agent

- **No catalog identity in the observation.** `observationKeys` contains no `catalogHash`, bundle version, or register-hash field. The agent cannot tell which catalog data version its stored ids refer to even though `catalog check` prints `22b2ffe4…` and `createRun` records it.
- **No catalog-browse tool.** The probe's `catalogBrowseToolNames` filter returned `[]` (`/catalog/i` over all tool names). `get_crop_guide` is a single-crop helper with a code-defined bulletin, not a register/definition browser; there is no `get_catalog_version` or reference-register read.
- **No explicit "id vs definition" labeling.** `field.crop.id` and the `get_crop_guide` payload are not tied together by a stated source/bundle tag, so "this id came from that register version" is an inference the agent must make itself.

## Fix

1. Add `catalogHash` and, for id-bearing views, an `idSource: 'catalog'` tag to `src/farmbench/engine/observe.ts#buildObservation:667`, sourced from `run.catalog.hash` through the observation options (the engine's `buildObservation` currently takes only state).
2. Add a read-only `get_catalog_version` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` returning `bundle.hash` and the per-register hashes; regenerate `input-schema-fallbacks.json`.
3. Make `get_crop_guide` echo the resolved register definition id and bundle hash alongside its code-defined bulletin.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667`, `#FieldObservation:173-190`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `--seed 1` probe fields `orientation.observationKeys`, `orientation.fieldObservationKeys`, `orientation.catalogBrowseToolNames`, `plant.storedCropStand`, `plant.observationCropAfterSettlement`.
