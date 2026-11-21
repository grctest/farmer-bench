# Stage 1 — Orientation

## Intended behavior

`lat.md/livestock#Herd` says `get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons so an agent can see due feed, water, bedding, vet and inspection work without hidden truth. `lat.md/tools#Observations` adds a compact `opportunities` list from `get_profit_levers`, and `lat.md/livestock#Poultry lifecycle and hatchery` expects `poultryAlerts` to feed observation. The tool catalog groups are in `lat.md/tool-catalog#Field and animals`.

## What works now

- `get_herd_status` is registered and phase-valid; seed-1 probe returned the opening `H-001` layer herd with species, head, health, condition, feed/water quality, premises and movement count.
- `get_profit_levers` is registered and now names the poultry seam explicitly: a `poultry` lever, label "Raise layers or broilers and sell eggs or meat", `tool: 'manage_poultry'`, `requires: 'a poultry flock'` (`src/farmbench/engine/profit-opportunities.ts:138-141`, available-case at `:338` and `:437`). This closes v2 CF-12's main discoverability half.
- `HerdObservation` now carries `productUnits` and `avgWeightKg` (`src/farmbench/engine/observe.ts:189-200`), and `poultryAlerts` output is folded into observation alerts (`observe.ts:930`).
- `poultryAlerts` (`src/farmbench/engine/poultry.ts:445-511`) emits `poultry:place:*`, `poultry:hatch:*`, `poultry:molt:*`, `poultry:shell:*` and `poultry:light:*` events, so hatch, molt, low shell quality and low photoperiod are all agent-visible.
- `manage_poultry` is registered (`src/farmbench/tools/registry/poultry.ts:23-143`) and is **not** in `LIVESTOCK_ONLY_TOOLS` (`src/farmbench/tools/registry.ts:458-468`), so `availableToolsForState` (`:471-489`) exposes it for every phase M/A/E even before a herd exists. Tool discovery is not gated.
- Provider-facing schemas are complete: `exportToolSchemas()` shows `eggs`, `hours`, `batchId`, `herdId` and the common handler keys on `manage_poultry` (v1 CF-1 / CF-14 fixed).

## What is broken or missing now

- `HerdObservation` still has no `poultryCycle` summary (batch phases, shell quality, photoperiod, lay multiplier). An agent must call `manage_poultry status` to see cycle internals. This is a minor residual of CF-12; the alerts and the status tool cover the operational need.
- The text prompt cheat-sheet `CORE_TOOL_ARGUMENTS` (`src/farmbench/providers/prompt.ts:102-134`) lists `manage_livestock: ['action','herd_id']` but no `manage_poultry`, `buy_livestock`, `sell_product`, `process_livestock` or `send_to_processing` (CF-20). Native schemas mitigate this for tool-native callers.
- Documentation drift: `lat.md/tool-catalog.md#Field and animals` still omits the poultry and predation tool groups; the prompt names `manage_species_detail` where the shipped tool is `register_species_detail` (CF-21).

## Exact fixes

- Add a compact `poultryCycle` view (active batch phase, shell quality, photoperiod, lay multiplier) to `HerdObservation` at `src/farmbench/engine/observe.ts:189-205` and populate it beside `productUnits` at `:696-698` / `:1798`.
- Extend `CORE_TOOL_ARGUMENTS` at `src/farmbench/providers/prompt.ts:102-134` with the livestock/poultry/sale argument lists (see CF-20 in findings-and-fixes.md).
- Parent-agent edit (outside this folder): update `lat.md/tool-catalog.md#Field and animals` and `lat.md/livestock#Poultry lifecycle and hatchery` to match current code.
