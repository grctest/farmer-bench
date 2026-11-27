# Stage 1 — Registry declaration

Does `TOOL_REGISTRY` declare the information tools for all phases?

## What works

- `get_info_network` is declared in `src/farmbench/tools/registry/observe.ts#observeToolEntries` at `order: 60`, `domain: 'observe'`, `phase: '*'` (lines 1429-1443), whose invoke returns `informationNetworkSnapshot(state)` with `code: 'OK'`. **[source-verified]**
- `scout_field_visit` is declared in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` at `order: 82 region` (line 535), `phase: '*'`, with a real paid handler. **[source-verified]**
- Both entry arrays are spread into `orderedTools` → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:125,136,587`); `TOOL_BY_NAME` throws on duplicates at construction (634-644). **[source-verified]**

## What is broken / missing

- None for declaration. The registry is a superset by design (`lat.md/tool-catalog.md:7`); visibility is a later filter, examined next.

## Fix

No change needed.
