# Stage 5 — Wildfire events

**Prompt requirement:** do smoke/wildfire events fire via `createEventSystem` and connect to apiary signals?

## What works

- The event system has a full roll/stage/active/score lifecycle (`src/farmbench/engine/events.ts#rollEvents`, `#stageForTick`, `#isEventActive:101-112`, `#createEventSystem`) and calibrated extreme packs (`calibrated-weather.ts#CALIBRATED_EXTREMES`; [[lat.md/events-markets#Events]]).
- `createApiarySystem` contains a fallback that would read a `wildfire_smoke` event as smokeIndex 80 when the work-window seam is absent (`src/farmbench/engine/bees.ts:778-782`), so the apiary path is capable of reacting to an event signal.

## What is broken / missing for an AI agent

- **No `wildfire_smoke` event exists.** `EVENT_CATALOG` in `events.ts:114-127` and the event catalog (`src/farmbench/catalog/data/events/events.json`) define drought, frost, breakdown, price_spike, hail, flood, fire, theft, wildlife, pest_outbreak, heat_wave/dome, cold_snap, storms, derecho, blizzard, etc. — no smoke or wildfire-smoke id. `isEventActive(state.events, 'wildfire_smoke', ...)` at `bees.ts:780` is a dead branch that never fires.
- Consequently the "wildfire event → apiary smoke" connection does not exist; smoke exposure comes only from the uniform `weather.ops` draw in the work-window seam (stage 2), with no severity, duration, notice or response-scoring path.
- An agent watching `manage_events` / observation events sees no smoke/wildfire event to prepare for; the only signal is the one-day cached `workWindow.smokeIndex`.

## How to fix

1. Add a cataloged `wildfire_smoke` event with return interval/severity bands in `events.json` and `CALIBRATED_EXTREMES`, wire it into `rollEvents`/`stageForTick`, and keep the `bees.ts:778-782` fallback live for event-driven smoke days.
2. Attach an event notice with `enablingTool: 'manage_bees action:harvest'` and an apiary severity signal to observation.
3. Alternatively, delete the dead fallback and explicitly document that smoke is a work-window flag only, not an event — but then stage 5 of this lens remains unsupported.
