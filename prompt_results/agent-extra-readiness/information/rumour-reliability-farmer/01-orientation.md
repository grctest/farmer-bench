# Stage 1 - Orientation

Verdict: **partial**. Rumour items reach the agent through `get_observation`;
`buildObservation` itself carries no rumour list, and the info-network readout
reports only a numeric counter.

## What the stage promises

`buildObservation` and info reads should surface rumours, their reliability tags
and the enabling brief/event tools before the agent acts.

## What the code does

- `src/farmbench/tools/registry/observe.ts` `observeToolEntries` (order 0,
  `get_observation`) appends
  `rumours: seededBriefingRumours(seed, yearIndex, observedDay, undefined, state.market)`
  at line 347, after `buildObservation(state, ...)`.
- `src/farmbench/engine/observe.ts#buildObservation` itself has no rumour field;
  its info slice (3430-3525) covers advice, subscriptions and pending advice.
- `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot`
  (144-180) publishes `rumours: info.rumours` - a numeric state field - plus
  `knowledgeFlags` and a catalogue containing `events: FARM_EVENT_OFFERS` and
  `adviceSources` (catalogue at 130-140). It is surfaced by `get_info_network`
  (`observe.ts:1528`).
- Every rumour item carries `tag`, `sourceTag`, `confidence`, `reliability`,
  `calibratedReliability`, `evidenceStrength`, `observedDay`, `claimDay`,
  `stale` and `stateChange: false`
  (`src/farmbench/engine/info-network.ts#RumourItem`, 192-217).

## What works

- Reliability tags are readable per item (`reliability` and the explicit alias
  `calibratedReliability`), with staleness measured against the claim day.
- Event offers are discoverable through `get_info_network`'s catalogue, and the
  `attend_event` tool is on the public surface (stage 4).

## What is missing

- `info.rumours` is never incremented anywhere in `src/` (only initialised to 0
  or spread): `src/farmbench/engine/market-advice.ts:194,458`,
  `src/farmbench/tools/registry/info-advice.ts:281,700`,
  `src/farmbench/tools/registry/info-economy.ts:148`. `get_info_network`
  therefore always reports `rumours: 0` while `get_observation` shows seven
  items - a stale duplicate field (finding RR-04).
- The rumour list is not part of the engine observation payload; an agent that
  reads only `buildObservation` output (not the `get_observation` tool wrapper)
  sees no rumours. In practice the tool is the only public path, so this is a
  layering note.

Runtime: **not re-probed**.
