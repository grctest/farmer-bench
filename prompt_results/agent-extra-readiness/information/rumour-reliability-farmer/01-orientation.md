# Stage 1 — Orientation

## Question

Does an agent see rumours, their reliability tags, and the enabling briefing/event tools before it acts?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` states that rumours carry explicit reliability, that `seededBriefingRumours` generates deterministic briefings, that `RUMOUR_RELIABILITY` and `rumourReliability` pin rumour trust, that `knowledgeFlagReduction` prices what better information removes, and that `FARM_EVENT_OFFERS`/`attendEvent` model event attendance. `lat.md/tools.md#Observations` says `buildObservation` is the compact view the provider loop rebuilds every round; `lat.md/tool-catalog.md#Info, compliance, and systems` registers the info/advice and events tool groups.

## What works

- The enabling tools are genuinely registered and phase-open: the `--seed 1` probe found `get_observation`, `get_advice`, `get_info_network`, `attend_event` and `subscribe` all present in `TOOL_REGISTRY` and in `availableToolsForState(state, 'morning')`. The registry assembles them at `src/farmbench/tools/registry.ts:118-120`, with `attend_event` contributed by `src/farmbench/tools/registry/info-economy.ts:1142` from `info-events.ts`.
- `get_observation` does return the briefing: `invokeTool(session, 'get_observation', {})` returned `ok: true` with `rumours` as a 7-item array carrying `tag`, `sourceTag`, `confidence`, `observedDay`, `claimDay`, `stale`, `stateChange` (`evidence/probe.out.json`, `observation.toolRumourCount: 7`).
- `get_info_network` echoes `knowledgeFlags` and a `catalogue` listing `events`, `adviceSources`, `sensors` and `subscriptions` (`src/farmbench/tools/registry/info-economy.ts:117-123,127-144`; probe `infoNetworkKeys`). An agent that knows to call it can discover the event offer ids.
- `attend_event` rejects an unknown id with `UNKNOWN_ID` and the full list of five valid event ids, so discovery by trial is bounded (`evidence/probe2.summary.json`).

## What is broken or missing for an AI agent

- **The canonical observation omits the briefing.** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`) has 31 keys and no `rumours` or `knowledgeFlags` key (probe: `buildObservationHasRumours:false`, `buildObservationHasKnowledgeFlags:false`). Rumours are appended only inside the `get_observation` tool handler at `src/farmbench/engine/observe.ts:265-270`. The provider prompt is built from `cachedObservation` (`src/farmbench/providers/prompt.ts:216-233`), which calls `buildObservation` (`src/farmbench/engine/observe.ts#cachedObservation:89,101`); a text-only model therefore sees no rumour briefing unless it independently discovers and calls the tool.
- **No enabling hint.** `buildObservation` mentions neither `get_observation` nor `attend_event` (grep: zero matches in `observe.ts`), so the agent gets no `opportunity`/`alert` nudge analogous to the work-order enabling hints described in `lat.md/tools.md#Observations`.
- **Two contradictory rumour surfaces.** `get_observation.rumours` is an array of seven briefing items, while `get_info_network.rumours` is the number `0` (probe `probe3.out.json`); the state seam declares `infoNetwork.rumours: number` at `src/farmbench/engine/state/types.ts:227` and is never populated by `seededBriefingRumours`.

## Fix

1. Add a bounded `rumours` view (the seven `RumourItem`s for the current day) and a `knowledgeFlags` view to `src/farmbench/engine/observe.ts#buildObservation:667`, so `cachedObservation` and the provider prompt surface the briefing without a prior tool call.
2. Add an `opportunity` entry in `buildObservation` naming `get_observation` (free morning briefing) and `attend_event` (flag-granting events) with their prerequisites, matching the existing enabling-tool pattern.
3. Make the two reads agree: rename the state field to `rumourCount` or have `informationNetworkSnapshot` (`src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127`) call `seededBriefingRumours` with the session seed and return the same 7-item array as `get_observation`.

## Evidence citations

`src/farmbench/engine/info-network.ts#seededBriefingRumours:249`, `#RUMOUR_RELIABILITY:161`; `src/farmbench/engine/observe.ts#buildObservation:667`, `#cachedObservation:89`, `:265-270`; `src/farmbench/providers/prompt.ts:216-233`; `src/farmbench/tools/registry.ts:118-120`; `src/farmbench/tools/registry/info-economy.ts:1142`, `#informationNetworkSnapshot:127`; `src/farmbench/engine/state/types.ts:227`; probes `probe.out.json` (`observation`), `probe2.summary.json`, `probe3.out.json`.
