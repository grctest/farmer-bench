# Stage 4 - Tool exposure

Verdict: **works**. Rumour reads and event attendance are registered, routed and
callable.

## What the stage promises

Rumour reads and event attendance must be real public tools.

## What the code does

- Rumour read: `get_observation` (`src/farmbench/tools/registry/observe.ts`,
  order 0, phase `*`) returns the seeded list (line 347).
- Info read: `get_info_network` (`observe.ts:1519-1531`) returns the network
  snapshot and catalogue.
- Event attendance: `attend_event`
  (`src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries`, 23-88),
  `domain: 'observe'`, phase `*`, registered through
  `src/farmbench/tools/registry/info-economy.ts:1376` and
  `src/farmbench/tools/registry.ts:145`.
- Handler aliases: `eventId`, `event`, `event_id` (info-events.ts:35).
- Fallback schema keys for `attend_event` come from
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (1411-1429)
  over the generated table; the table contains `eventId` but not `event` or
  `event_id`.

## What works

- Both tools are in the ordered registry, so the dispatcher routes them by
  name; `attend_event` is listed in the registry inventory test
  (`tests/unit/tools/registry-inventory.test.ts:41`).

## Notes

- The handler accepts `event`/`event_id` but the schema surface does not
  advertise them, so an agent using snake_case can be rejected before the
  handler runs (finding RR-05).
- Runtime: **not re-probed**.
