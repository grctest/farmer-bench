# Stage 1 — Orientation

Do `buildObservation` and the info reads surface rumours, their reliability tags and the enabling brief/event tools?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Rumours delivered in `get_observation` | Yes | `src/farmbench/tools/registry/observe.ts:347-353` |
| Reliability tag published per rumour | Yes | `RumourItem.reliability` `src/farmbench/engine/info-network.ts:186-204`, set at `:235-241` |
| Briefing tags stable and ordered | Yes | `BRIEFING_RUMOUR_TAGS` `info-network.ts:320-328` |
| Event tool advertised | Yes | `attend_event` `src/farmbench/tools/registry/info-events.ts:27-32` |
| Event offers published | Yes | `FARM_EVENT_OFFERS` `info-network.ts:581-617`, surfaced at `info-events.ts:45` |

## Trace

- Tool/schema: `get_observation` invoke `observe.ts:320`.
- Registration/availability: `infoEventsToolEntries` merged through `info-economy.ts:1362`.
- Handler: `seededBriefingRumours(seed, yearIndex, observedDay, undefined, state.market)` (`observe.ts:347`).
- Engine mutation: none; rumours are observations (`RumourItem.stateChange: false`, `info-network.ts:202`).
- Observation/alert: rumours returned in the tool result.
- Evidence class: source-verified.

Verdict: Stage functional.
