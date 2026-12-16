# Stage 1 — Orientation

Question: do `buildObservation` and the info reads surface rumours, their reliability tags and the enabling brief/event tools?

## What works

- `src/farmbench/tools/registry/observe.ts` (line ~351) appends `seededBriefingRumours(seed, yearIndex, observedDay, undefined, state.market)` to the `get_observation` result, so every observation carries seven rumour rows.
- `src/farmbench/engine/observe.ts#buildObservation` publishes `info.knowledgeFlags` through `knowledgeFlagReadouts` (line ~4152) and `info.eventOffers` through `eventOfferReadouts` (line ~4155); each offer names `enablingTool: 'attend_event'` (source-verified).
- The dashboard's town board additionally reads `townBoardRumours` (`src/_elysia/app/src/sessions/observation.ts` line ~3077), which copies only published fields.

## What is broken or missing

- The `get_observation` rumour rows have no enabling tool pointer back to the town-board/event surface; event offers do name `attend_event`, so this is minor.
- Rumour `trackRecord` is `'not-recorded'` on the town board (`info-network.ts#TownBoardRumour`), so the trust band cannot be checked against history.

## Evidence

- Source-verified: `observe.ts` lines 320–360, `observe.ts` info view lines 4150–4160.
