# Stage 2 - Event rolling

Question: does `createEventSystem` actually roll a seeded `price_spike` in a default run?

## Verdict

Fully functional. The event is in the catalog with a non-zero annual probability, the event system is in the canonical system set, and the seeded roll can produce it; the deterministic arm path exists as a fallback.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Catalog row | `src/farmbench/catalog/data/events/events.json:31-39`: `price_spike`, trigger markets, annual probability 0.2, duration 4 ticks, severity low, affected markets | source-verified | Pass |
| Duration | `duration_ticks: 4` = one full day of four phases | source-verified | Pass (F04-1 resolved) |
| Seeded roll | `engine/events.ts#rollEvents` on the `events` RNG stream, from the catalog probability | source-verified | Pass |
| Live caller | `createEventSystem` is a canonical TickSystem (`systems.ts`; `tick.ts#CANONICAL_SYSTEM_ORDER`) | source-verified | Pass |
| Deterministic arm | `events.ts#armCatalogEvent` (361+) through `arm_disaster_campaign` with `eventId` (`tools/registry/events.ts:266-294`); starts at morning of the chosen day | source-verified | Pass |
| Arm is future-only | `startDay <= clock.day` rejected (`tools/registry/events.ts:267-273`) | source-verified | Pass |
| Duplicate arm | `ALREADY_ACTIVE` by stable id (280-287) | source-verified | Pass |

## Trace

The event system runs every tick and draws from the isolated `events` stream against the catalog's annual probability, staged over the year. `price_spike` is a normal catalog row, so the roll can select it. When the agent wants the event deterministically it calls `arm_disaster_campaign` with `eventId: 'price_spike'` and a future `startDay`; `armCatalogEvent` creates `EV-<year>-armed-price_spike-<day>` with a morning start and the catalog duration, and the market system picks it up through the same `isEventActive` window.

## Findings

None at this stage.
