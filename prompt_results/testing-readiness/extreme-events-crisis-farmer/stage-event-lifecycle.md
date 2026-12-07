# Stage: event lifecycle, magnitude and breadth

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `createEventSystem` | yes | yes | tick | yes | notices | per tick | yes |
| `stageForTick` | yes | yes | notice staging | yes | notice stage | per tick | yes |
| `isEventActive` | yes | yes | many systems | yes | alerts | per tick | yes |
| `eventMagnitude` | yes | yes | breadth/events | yes | summary | per event | yes |
| `stockOutImpact` | yes | no live caller | - | not implemented | - | - | - |
| `rollEvents` | yes | no live caller | - | not implemented | - | - | - |

## Trace

- Tool/schema: `get_events` / `get_event_breadth` in `src/farmbench/tools/registry/events.ts` expose summaries; `arm_disaster_campaign` arms campaigns.
- Registration/availability: `createEventSystem` (`src/farmbench/engine/events.ts:747`) is the live tick system. Catalog events are scheduled with catalog probabilities in `stagedEventNotices` (`events.ts:304-358`), which uses `stageForTick` (`events.ts:330`).
- Handler: `isEventActive` uses an inclusive start and exclusive expiry (`events.ts:460-471`), matching notices. `eventMagnitude` maps a family band and raw severity to a midpoint/lerp, rounded and clamped to `EVENT_MAGNITUDE_CEILING = 1.5` (`src/farmbench/engine/events-breadth.ts:56-77`). `eventLossCents` clamps the magnitude factor to 1 and the compound factor to 2 (`events-breadth.ts:128-149`), so a loss never exceeds quoted exposure.
- Engine mutation: `createEventSystem` appends events, posts fire losses once via a ledger once-key (`events.ts:920-949`), applies compound factor from `compoundEventFactor(activeCount)` (`events.ts:909-915`), and raises the cached smoke index on a wildfire onset (`events.ts:995-1010`).
- Scheduler/Night caller: event system runs each phase on the `events` stream; notices are emitted for watch/warning.
- Persisted state/invariants: events are part of core state and validated by the hub.
- Observation/alert: `summarizeEventBreadth` emits one row per event with stage, magnitude and affected systems (`events-breadth.ts:167-192`); notices carry days-to-onset and an enabling tool (`events.ts:346-355`).
- Ledger/NAV: fire losses and event expenses post balanced entries; structure write-downs couple to NAV.

## Dead documented helpers

`rollEvents` (`events.ts:500-522`) and its private `EVENT_CATALOG` (`events.ts:484-497`) have no caller outside the module (grep for `rollEvents(` and `EVENT_CATALOG` returns only the definition and the loop inside `rollEvents`). `stockOutImpact` (`events-breadth.ts:110-125`) also has no caller. `lat.md/events-markets.md:31` and `:45` present these as the event-selection and stock-out damage paths. They are legacy helpers, not implemented loops. Recorded as `EVT-03`.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
