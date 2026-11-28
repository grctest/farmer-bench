# Stage 5 — Wildfire events (smoke and bees)

**Intent.** Smoke/wildfire events should fire and expose a signal the apiary can read (`lat.md/events-markets.md#Events`).

**Source-verified [S].** `events.ts#createEventSystem:302` rolls events; on `wildfire_smoke` it raises `state.extendedSystems.workWindow.today.smokeIndex` (`:485-514`). `bees.ts:919-921` reads that index (with `isEventActive(state.events,'wildfire_smoke',...)` as fallback) and routes it into forage/honey logic.

**Findings.** No open finding at this stage — wildfire events fire and connect to apiary behavior through the smoke index, confirmed live this run.
