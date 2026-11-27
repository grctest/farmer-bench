# Stage 4 — Tool exposure

## Question

Are rumour reads and event attendance registered, routed, callable from the public surface, and do they reject bad input cleanly?

## Intended contract (docs)

`lat.md/tools.md#Tool registry` declares one immutable catalog of every tool; `lat.md/tool-domains.md#Registry groups` says domain arrays are spread into that registry; `lat.md/tool-domains.md#Schema fallbacks` says generated fallback schemas let native callers pass real arguments; `lat.md/tool-plumbing.md#System tool groups` places info-economy and info-events in the system tool groups.

## What works

- Registered and routable: `TOOL_REGISTRY` contains `get_observation` (order 0 of `observeToolEntries`, `src/farmbench/tools/registry/observe.ts:247-274`), `get_advice`, `get_info_network`, `subscribe`, and `attend_event`. `attend_event` is contributed by `infoEventsToolEntries` (`src/farmbench/tools/registry/info-events.ts:23-89`) spread into `infoEconomyToolEntries` at `src/farmbench/tools/registry/info-economy.ts:1142`, which is spread into the registry at `src/farmbench/tools/registry.ts:119`.
- Phase-open and callable: the probe found all five names in `availableToolsForState(run.state, 'morning')`; `invokeTool` with `get_observation`, `get_info_network` and `attend_event` returned `ok: true` for valid calls. `exportToolSchemas()` exposes each with `additionalProperties: false` and an `eventId` key, so a native tool caller can supply the event id (`evidence/probe2.summary.json`).
- Clean rejections: unknown event id → `UNKNOWN_ID` with all five valid ids; wrong phase → `WRONG_PHASE` with `detail: 'event runs in afternoon'`; second attendance of the same event → `ALREADY_ATTENDED` (`info-events.ts:49-56`; probe results). `attendEvent` itself enforces phase, owner-hours and funds preconditions (`info-network.ts#attendEvent:386-425`), so those codes are real, not hand-waved.
- The fallback schema path is live for these tools: `eventId` is present in `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:343`) and merged by `fallbackArgKeysFor`, matching `lat.md/tool-domains.md#Schema fallbacks`.

## What is broken or missing for an AI agent

- **`attend_event` is advertised in every phase but only some events can be attended then.** The tool is registered `phase: '*'` (`info-events.ts:30`), while each `FarmEventOffer` pins a phase (`info-network.ts:428-464`): two morning, one afternoon, two evening. A morning agent calling `attend_event` for `resistance_management_workshop` gets `WRONG_PHASE` rather than the tool being filtered out. The probe observed this exact rejection.
- **The fallback schema is a ~250-key union for every info tool.** `get_observation`, `get_info_network`, `get_advice` and `attend_event` all expose the same broad generated key set (`additionalProperties: false`, no required fields), so a native caller gets little guidance about which argument actually matters. Only `eventId` matters for `attend_event`, yet `get_observation` also advertises `eventId` and hundreds of irrelevant keys.
- **No schema advertises the event offer ids.** The agent learns the five ids only by reading `get_info_network.catalogue.events` or by triggering `UNKNOWN_ID`; the registry entry's description names "a published workshop, training or clinic" without listing them (`info-events.ts:31-32`).
- `get_info_value` / `manage_info` are not registered (probe `registered.manage_info:false`, `get_info_value:false`); that is consistent with docs but means info monetization is not available under those guessed names.

## Fix

1. Split `attend_event` into phase-scoped registrations or set each entry's `phase` from `offer.phase`, so `availableToolsForState` only advertises events attendable now; keep the `WRONG_PHASE` guard as a backstop.
2. Give the info tools hand-written closed schemas (`{ eventId }` for `attend_event`, `{}` for `get_observation`/`get_info_network`) instead of the generated union, so native tool callers see the true argument surface.
3. Include the five `FARM_EVENT_OFFERS` ids (and their phases/fees/flags) in the `attend_event` tool description and in `buildObservation`'s enabling hint.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#observeToolEntries:247`, `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries:23-89`, `src/farmbench/tools/registry/info-economy.ts:1142`, `src/farmbench/tools/registry.ts:118-120`, `src/farmbench/engine/info-network.ts#attendEvent:386`, `#FARM_EVENT_OFFERS:428`, `src/farmbench/tools/input-schema-fallbacks.ts:343`, `src/farmbench/runner/dispatcher.ts#invokeToolCore:1314`; probes `probe.out.json` (`exposure`), `probe2.summary.json`; `lat.md/tools.md#Tool registry`, `lat.md/tool-domains.md#Schema fallbacks`.
