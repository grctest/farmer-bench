# Stage 1 — Registry declaration

Does `TOOL_REGISTRY` declare the information tools for all phases?

**Yes for the named tools.** `get_info_network` is an `observe` entry at order 60 with
`phase: '*'` and a handler that returns `informationNetworkSnapshot(state)`
(`tools/registry/observe.ts:1516-1531`). `scout_field_visit` is an `observe` entry at order
81 with `phase: '*'` and a real paid handler that appends scouting history
(`tools/registry/info-economy.ts:591-...`). `get_observation` is also `phase: '*'`
(`tools/registry/observe.ts:315-319`).

`TOOL_REGISTRY` is assembled once from per-domain ordered entries and sorted, then indexed
by `TOOLS_BY_PHASE` with `'*'` tools present in every phase
(`tools/registry.ts:133-150`, `tools/registry.ts:883-895`). A `'*'` tool is therefore
available in morning, afternoon, evening, night and reflection (subject to the dispatcher's
reflection filter, which admits read-only tools).

## What is declared but not registered

`exportToolSchemas()` intentionally appends `consultationAliasToolEntries` and
`ENV_ALIAS_TOOLS` to the registry schema list (`tools/registry.ts:1052-1068`):

- `request_consultation` (alias of `manage_consultation`,
  `tools/registry/consultation.ts:30-32`, `385-420`);
- six environment aliases: `get_field_weather`, `get_planting_thermal_advice`,
  `get_rain_exposure`, `pause_spray`, `resume_spray`, `set_field_layout`
  (`tools/input-schema-fallbacks.ts:16-23`).

None of these is part of `TOOL_REGISTRY`, `TOOLS_BY_PHASE` or `TOOL_BY_NAME`. They are
"declared" only in the schema export and resolvable only by `findTool`
(`tools/registry.ts:900-906`). See 06-canonical-alias.md.

**Runtime not re-probed.**
