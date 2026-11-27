# Event lifecycle

Events are catalog-driven and extreme packs are consulted; pre-onset staging is not emitted to the agent.

- **S** `src/farmbench/catalog/data/events/events.json` ships 36 ids including `derecho`, `flood`, `heat_dome`, `blizzard`, `severe_drought`, `wildfire_smoke`, `replant_squeeze`. `src/farmbench/engine/events.ts#createEventSystem` (`:305`) resolves `state.climate.enabledExtremePack ?? state.runConfig.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK`; `#heatDomeArmedForYear` (`:184`) and `#hotDayStreak` gate heat domes at 35°C for 5 consecutive days (`:156–158`). **STALE:** earlier F1 claim that extreme packs are entirely inert.
- **S** scripted campaigns are live: `#startDisasterCampaign` (`:202`), `#armDisasterCampaign` (`:223`) and `runConfig.activeDisasterCampaign` expanded at Night by `activeCompoundDisasters(...)` (`:374–390`); `createRun` accepts `disasterCampaign` (`facade.ts:145`). `isEventActive` remains half-open `startTick <= tick < expiresAtTick` (`:110`).
- **S / R** `stageForTick` (`events.ts:742`) has no callers (grep over `src/`); **R** direct probe gave `watch` at tick 80, `warning` at 95, `active` at 110 for a `[90,100,140]` window, so the helper works but no notice is emitted. Finding EF-1 (High): notices are posted only at trigger/onset, so the agent has no advance warning.
- **S** `NOTICE-INCIDENT-*` handoff now calls `openIncident` for mapped event kinds (`events.ts:561–572`) — earlier "incidents are agent-initiated only" is **STALE**.

Verdict: event firing is live; disclosure timing is the remaining lifecycle defect.
