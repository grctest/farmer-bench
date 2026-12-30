# 04 — Event registration

## Scope

`createEventSystem` fire/breakdown structure paths; do extremes register as
damaging events?

## What the docs promise

`lat.md/events-markets.md` says events roll, stage and resolve, that
`createEventSystem` wires them into the tick, posts nightly `EVENT_WATCH` /
`EVENT_WARNING` notices with days-to-onset and an enabling tool derived from the
affected systems, and that `armCatalogEvent` (via `arm_disaster_campaign` with
`eventId`) stages **any** catalog event on a future day, "including low-rate or
otherwise unreachable hazards".

## Source evidence (`source-verified`)

- `src/farmbench/engine/events.ts#createEventSystem` (line 755) rolls every
  catalog event per tick from `annual_probability` (except heat_dome, which uses
  the armed-year + hot-day-streak gate).
- `STORM_DAMAGE_EVENT_IDS` (line 429) = storm, derecho, hail, blizzard,
  winter_storm + wind, applied to structures, machinery and (through
  `STORM_OUTAGE_EVENT_IDS`) grid outage + incident.
- `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS`
  = `['fire','hail','derecho','blizzard','winter_storm']`; `events.ts` expands
  the damage loop with both sets, so **`fire` takes the full generic
  `applyStructureWeatherDamage` pass** (40 % at high severity, all structures)
  **and the targeted burn** (`state.structures[clock.day % length] - 25`,
  `events.ts` lines ≈990-1006) — two hits in one tick.
- `src/farmbench/engine/events.ts#armCatalogEvent` (line 358) appends an
  `EventState` to `state.events` only. The structural/machine/outage loops run
  over `triggered` (the fresh roll), never over previously-armed events, so an
  armed single catalog event does not apply structural damage when its day
  arrives.
- `stagedEventNotices` + `eventEnablingTool` derive the warning tool from
  `affected_systems`: `hail` in `src/farmbench/catalog/data/events/events.json`
  has only `["agronomy"]` → `scout_field`.

## Runtime probe (`runtime-probed`)

- **Fire double damage** (fire-only catalog, seed `fire-probe`, day 100 night):
  all six structures −40 % and the targeted index (`100 % 6 = 4` → `water_system`)
  an extra −25 % (`70 → 30 → 5`). Notices: `EVENT_FIRE`, `MACHINE_FIRE`,
  `INCIDENT_BARN_FIRE`, `STRUCTURE_STORM_DAMAGE`.
- **Armed hail is a structural no-op** (seed `arm-probe`): `armCatalogEvent(hail,
  day 100)` then run the events system on day 100 night → structures unchanged
  `[70,70,70,80,70,60]`, event `hail` is present on day 100.
- Natural rolls (seeds 1-12) do damage structures (see 02 and 07).

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- Outcome: **Broken — fire double-damages, armed events do not register damage.**

## Gaps and fixes

1. **Remove `fire` from the generic structure-damage branch.** The targeted
   25 % burn already models a structure fire. Either remove `'fire'` from
   `STRUCTURE_DAMAGE_EVENT_IDS` (keeping it only in the targeted-burn loop) or
   skip the generic pass for `eventId === 'fire'` in `events.ts` around the
   `applyStructureWeatherDamage` call.
2. **Apply damage for armed events on their onset tick.** In `createEventSystem`,
   when an event in `state.events` has `startTick === clock.ticks` and was armed
   (e.g. id prefix `EV-…-armed-`), run the same storm/structure/outage paths as a
   `triggered` event (guarding with `lastStormDamageEventId`/once keys so replay
   cannot double-apply). Otherwise `arm_disaster_campaign eventId=hail` is a
   notice-only event for structures.
3. **Add `structures` to the hail catalog event's `affected_systems`** so the
   `EVENT_WATCH`/`EVENT_WARNING` message names `get_structure_status` instead of
   `scout_field`.
4. **Make the generic storm loop swath-aware for structures** (see 03) and stamp
   `lastStormDamageEventId` on structures exactly as `applyFloodAssetExposure`
   does, so a replayed tick cannot double-damage.

