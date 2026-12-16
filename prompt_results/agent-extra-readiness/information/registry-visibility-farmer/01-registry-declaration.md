# Stage 1 — Registry declaration

Question: does `TOOL_REGISTRY` declare the information tools for all phases?

## What works

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` is assembled once from domain entry arrays and frozen; `get_info_network` is declared by `src/farmbench/tools/registry/observe.ts#observeToolEntries` at order 60 with `phase: '*'`, and `scout_field_visit` by `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` with `phase: '*'` (source-verified).
- `INFORMATION_DOMAIN_TOOL_NAMES` enumerates the info-advice, info-economy, info-value entries plus `get_info_network`, `get_observation`, `manage_consultation` and `request_consultation`, so the text prompt's 200-name slice cannot hide discovery tools (registry.ts lines ~211–225).
- Duplicate registration throws at module load through the frozen name index (`TOOL_BY_NAME`).

## What is broken or missing

- `get_advice` and `attend_event` are declared `phase: '*'` but are mutations (`readOnly: false` / no readOnly), which the night gate later refuses (Stage 7).

## Evidence

- Source-verified: `registry.ts` lines 190–260, 900–930; `observe.ts` lines 1518–1535; `info-economy.ts` line 628; `info-advice.ts` line 235; `info-events.ts` line 27.
