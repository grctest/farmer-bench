# Stage 4 — Tool exposure

Question: are rumour reads and event attendance registered, routed and callable from the public surface?

## What works

- `get_observation` (`src/farmbench/tools/registry/observe.ts`, order 0) returns the rumour rows; it is phase `'*'` and dispatched through `src/farmbench/runner/dispatcher.ts#invokeTool`.
- `attend_event` is registered by `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries` at order 85, domain `observe`, phase `'*'`, with a schema that accepts `eventId`/`event`/`event_id` and an `anyOf` required alternative (source-verified).
- The handler resolves the offer through `farmEventOffer` and answers an unknown id with `UNKNOWN_ID` plus the published list, so the agent can correct itself without a schema dead end.

## What is broken or missing

- Nothing at this stage; attendance and rumour reads are exposed and callable.

## Evidence

- Source-verified: `info-events.ts` lines 27–120; `observe.ts` order-0 entry.
