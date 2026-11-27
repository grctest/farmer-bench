# Stage 1 — Orientation

## Question

Does the agent see quantities and money fields with their units before any conversion?

## Intended contract (docs)

`lat.md/core-primitives.md#Units` (lines 19–23) says canonical units are shared by every domain module. `lat.md/tools.md#Observations` (lines 19–24) promises a compact agent view of farm truth; `lat.md/tool-catalog.md#Observation and memory` names `get_inventory` and observability reads. `lat.md/invariants.md#Invariant hub` (lines 9–11) requires non-negative safe-integer sweeps on every validated tick and persisted read. `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) says tool schemas expose `quantity units`, `unit`, `qty`, and species/head arguments to native callers.

## What works

- `get_inventory` is registered, phase `*`, read-only, and reachable: seed-1 probe `invokeTool(session, 'get_inventory', {})` returned `ok: true` with each lot carrying `quantity` + `unit` + `valueCents`, e.g. `L-001 diesel 1000 L 120000`, `L-002 layer-ration 2000 kg 76000`, `L-004 spare-parts 1 lot 100000` — all opening lots have safe-integer quantities and values (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, definition at lines 333–357).
- `get_finance` returns cash/credit in cents (`cashCents: 10000000`, `operatingLineCents: 5000000`), all safe integers (`src/farmbench/tools/registry/observe.ts:502`).
- Fallback schemas do expose the needed keys. `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (lines 318–326) includes `unit`, `quantity`, `quantityKg`, `qty`, `quantityBu`; seed-1 probe confirmed `sell_spot`, `sell_bulk_lot`, `store_root_crop`, and `manage_storage` all advertise `quantity`, `qty`, `unit`, `quantityKg`.
- Tool registry is clean: 408 tools, **no duplicate names**; `providerVisibleTools()` and `exportToolSchemas()` both return 408.

## What is broken or missing for an AI agent

- **The main observation carries no inventory at all.** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`) produced **30 keys with no `inventory`/`lots` key** in the seed-1 probe. An agent reading only `get_observation` cannot see any stored quantity or unit; it must make a separate `get_inventory` call.
- **No conversion affordance is advertised.** Scanning all 408 tool names for `convert|scale|round|unit` returned only `get_community` (substring false positive) and `convert_field_to_energy` (a land enterprise, not a unit conversion). The persona's t/cwt/kg conversion has no tool.
- **Units are not paired with quantities in the observation text.** `observationMentionsQuantity: false`; the `units` substring appears only incidentally. Fields are rendered with `acres`, `soilWaterMm`, `soilNitrateKgHa` but no inventory quantity/unit pairs (`main.ts` probe).

## Fix

1. Add a compact `inventory: { id, productId, quantity, unit, valueCents }[]` view to `buildObservation` (capped/paginated) so a text-only agent sees quantities with units in the primary observation.
2. Advertise the canonical unit vocabulary from `CANONICAL_UNITS` in the observation or a `get_units` read tool, and expose the conversion helpers as a `convert_units` read-only tool (see stage 2).
3. Document in `lat.md/tools.md#Observations` that inventory quantities are *not* in `get_observation` until this is implemented, so prompt authors do not assume otherwise.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#observeToolEntries:333-357`, `#get_inventory`, `#get_finance:502`; `src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/tools/input-schema-fallbacks.ts:318-326`; probes `discovery.ts` (`toolSurface`, `observation`), `main.ts` (`orientation`).
