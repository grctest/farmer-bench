# Stage 2 — Event rolling

Gate: **Reachable**; whether seed 42 rolls one naturally is **not re-probed**.

Does `createEventSystem` actually roll a seeded `price_spike` in a default run?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `get_events`; `arm_disaster_campaign` (`events.ts` registry `231-282`) |
| Handler | `createEventSystem` (`events.ts:747-1271`); `armCatalogEvent` (`events.ts:361-414`) |
| Engine mutation | appends to `state.events` (`events.ts:1025`) |
| Scheduler/Night caller | registered `systems.ts:169` |
| Persisted state | `state.events` with `startTick`/`expiresAtTick` |
| Observation/alert | `EVENT_PRICE_SPIKE` notice (`events.ts:1057-1067`); staged watch/warning (`events.ts:304-358`) |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/events.ts#createEventSystem` |
| Evidence | source-verified (mechanism); reachability of a natural roll not re-probed |

## Trace

`price_spike` is a catalog event with `annual_probability: 0.2`,
`duration_ticks: 1`, `severity: low` (`events.json:31-39`). The per-phase draw
`1 - (1 - p)^(1/TICKS_PER_CROP_YEAR)` is rolled at every phase
(`events.ts:766-806`). Whether seed 42 actually rolls one during a 365-day run
was not probed.

Deterministic reachability exists: `arm_disaster_campaign` with `eventId`
stages any catalog event on a chosen day via `armCatalogEvent`
(`events.ts` registry `254-282`; engine `events.ts:361-414`), which is the
reliable path for this persona. `armCatalogEvent` starts the event at the
**morning** tick with `duration_ticks` (1 for `price_spike`)
(`events.ts:366-382`). That timing matters for stage 6.
