# 01 — Orientation

**Stage question:** do `buildObservation` and the info reads surface rumours,
their reliability tags and the enabling brief/event tools?

## What works

- `get_observation` is registered in the available tool surface and its handler
  appends `rumours: seededBriefingRumours(seed, yearIndex, observedDay, undefined, state.market)`
  on every read (`src/farmbench/tools/registry/observe.ts:370`; caller chain:
  `observeToolEntries` → registry → dispatcher → `get_observation`).
- `get_info_network` is registered (`src/farmbench/tools/registry/observe.ts:1625`)
  and returns `informationNetworkSnapshot(state)`
  (`src/farmbench/tools/registry/info-economy.ts:144`), including
  `catalogue.events` (5 events) and `catalogue.adviceSources` (8 sources).
- `get_advice` and `attend_event` are registered and callable
  (`src/farmbench/tools/registry/info-advice.ts`, `info-events.ts`).

## Runtime probe (seed 1, day 1, morning)

- Available tool surface contains `get_observation`, `get_info_network`,
  `get_advice`, `attend_event`, `get_events` (all `true`).
- `get_observation.code = OK`; `data.rumours.length = 7`.
- First rumour: `{ tag: "price", sourceTag: "neighbour_coffee", confidence: 0.38,
  reliability: 0.45, calibratedReliability: 0.45, evidenceStrength: 0.8501,
  observedDay: 1, claimDay: 0, stale: false, stateChange: false }`.
- `get_observation.data.info` is **absent** on a fresh run.
- `get_info_network`: `knowledgeFlags: []`, `rumours: 0`,
  `catalogue.events.length: 5`, `catalogue.adviceSources.length: 8`.

## What is broken or missing for an AI agent

1. **`buildObservation` itself never carries rumours.** The `rumours` array is
   appended by the `get_observation` handler after `buildObservation` returns
   (`src/farmbench/tools/registry/observe.ts:370`). Callers of
   `buildObservation` alone (e.g. provider prompt builders that use the raw
   observation) see no rumour rows. Confirmed by
   `src/farmbench/engine/observe.ts:5509` (no `rumours` field in the returned
   object).
2. **The `info` slice is gated on prior info-network state.** `infoView` is
   `undefined` when `state.extendedSystems?.infoNetwork === undefined`
   (`src/farmbench/engine/observe.ts:5632-5634`, spread at `:6017`). On a fresh
   farm the agent cannot see `knowledgeFlags`, `eventOffers`, or `adviceSources`
   in an observation until after it has already called an info tool.
3. **`get_info_network` publishes a dead counter.** `informationNetworkSnapshot`
   returns `rumours: info.rumours` (`info-economy.ts:148`), but `info.rumours`
   is never written anywhere (always 0; declared `number` at
   `src/farmbench/engine/state/types.ts:234`). The response shows
   `rumours: 0` beside 7 real briefing rumours.
4. **Tool descriptions hide the enabling surface.**
   `get_observation` is described only as "Return the current agent-visible
   observation" (`observe.ts:317`), `get_info_network`'s description omits
   knowledge flags/events/rumours (`observe.ts:1633`), and fresh-state
   `get_info_network` does not include the `flagReduction` /
   `alreadyAttended` fields — those exist only in
   `eventOfferReadouts` (`info-network.ts:786`) inside the gated observation
   `info` slice.

## Fixes

- Add `rumours: seededBriefingRumours(...)` to `buildObservation` (or to a
  shared projection called by both), passing `seed` and `state.market`; keep
  the handler append for compatibility.
- Build a minimal `eventOffers`/`knowledgeFlags` readout even when
  `infoNetwork` is absent (`eventOfferReadouts([])`), so day-1 orientation
  exposes the event calendar and reductions.
- Remove `rumours` from `informationNetworkSnapshot` or repopulate it with
  `townBoardRumours(...)` from the tool handler, where `seed`/market are
  available; do not publish a never-written 0.
- Extend the `get_observation` and `get_info_network` tool descriptions to name
  rumours, reliability tags and knowledge flags.

## Evidence

- `source-verified`: `observe.ts:5509`, `observe.ts:5632`, `observe.ts:6017`,
  `tools/registry/observe.ts:370`, `tools/registry/observe.ts:1625`,
  `tools/registry/info-economy.ts:144`, `engine/state/types.ts:234`.
- `runtime-probed`: P1 in [verification.md](verification.md).
