# 04 — Tool exposure

**Stage question:** are rumour reads and event attendance registered, routed
and callable from the public surface?

## What works

- `get_observation` (order 0, domain `observe`, phase `*`) is registered and
  returns the rumour array (`tools/registry/observe.ts:318-380`).
- `get_info_network` (order 60) is registered and returns the network snapshot
  (`tools/registry/observe.ts:1625-1638`).
- `get_advice` (order 54) is registered (`tools/registry/info-advice.ts:271`).
- `attend_event` (order 85) is registered in `infoEventsToolEntries`
  (`tools/registry/info-events.ts:25-120`), exposed through the info-economy
  group and installed in the registry.
- Argument-schema fallbacks include `eventId`/`event`/`event_id` for
  `attend_event` and the `get_advice` aliases
  (`tools/input-schema-fallbacks.ts:1491`, `:1559`), so ordinary LLM argument
  naming reaches the handler.

## Runtime probe (seed 1)

| Call | Result |
|---|---|
| `availableToolsForState` contains `get_observation` | `true` |
| contains `get_info_network` | `true` |
| contains `get_advice` | `true` |
| contains `attend_event` | `true` |
| contains `get_events` (seasonal events) | `true` |
| `get_observation` | `code: OK`, 7 rumours |
| `get_info_network` | `code: OK`, 5 events, 8 advice sources |
| `get_advice` (extension_bulletin/yield) | `code: OK` |
| `attend_event` in matching phase | `code: OK` |
| `attend_event` in wrong phase | `code: WRONG_PHASE` |
| duplicate `attend_event` | `code: ALREADY_ATTENDED` |

## What is broken or missing for an AI agent

1. **No dedicated rumour tool and a generic description.** Rumours only arrive
   as a side-field of `get_observation`, whose description does not mention
   them (`tools/registry/observe.ts:317`). An agent doing tool discovery by
   description has no signal that `get_observation` is the rumour read.
2. **`get_info_network` does not surface the actionable event readout.**
   `informationNetworkSnapshot` (`info-economy.ts:144`) returns
   `catalogue.events` (raw `FARM_EVENT_OFFERS` without `flagReduction` or
   `alreadyAttended`) instead of the `eventOfferReadouts` projection. On a
   fresh run the `eventOffers` projection is absent because the observation
   `info` slice is gated on `infoNetwork` (see 01-orientation).
3. **`get_info_network` reports `rumours: 0`**, even while `get_observation`
   returns 7 rumour rows. An agent trusting the network read would believe no
   rumour exists.
4. **`attend_event` is callable in a wrong phase** rather than hidden; it
   correctly returns `WRONG_PHASE` with the offer's phase in `detail`, which is
   a recoverable error, not a blocker.

## Fixes

- Mention rumours/reliability in the `get_observation` description and add a
  `get_rumours` alias (or make `get_info_network` include the seeded array).
- Return `eventOfferReadouts(info.knowledgeFlags ?? [])` from
  `informationNetworkSnapshot`, so `get_info_network` itself exposes the
  reductions and attended state.
- Remove the dead `rumours` counter or populate it with the generated rows.

## Evidence

- `source-verified`: `tools/registry/observe.ts:317-380`, `:1625-1638`,
  `tools/registry/info-events.ts:25-120`, `tools/registry/info-advice.ts:265-320`,
  `tools/input-schema-fallbacks.ts:1491`, `:1559`.
- `runtime-probed`: P1, P3 in [verification.md](verification.md).
