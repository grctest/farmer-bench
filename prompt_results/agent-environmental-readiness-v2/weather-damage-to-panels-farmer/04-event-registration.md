# Stage 4 - Event registration

Question: do hail, derecho, blizzard and fire register as damaging events that reach structures?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Events trigger from a seeded per-tick probability.** `createEventSystem` (`src/farmbench/engine/events.ts:753-840`) rolls each catalog event once per (day, phase, event id) and materialises an `EventState` with id `EV-<year>-<day>-<phase>-<eventId>`, severity, affected systems and start/expiry ticks.
- **Structure-damaging ids are explicit.** `STRUCTURE_DAMAGE_EVENT_IDS` = fire, hail, derecho, blizzard, winter_storm (`src/farmbench/engine/infrastructure-assets.ts:112-119`) and `STORM_DAMAGE_EVENT_IDS` = storm, derecho, hail, blizzard, winter_storm, wind (`src/farmbench/engine/events.ts:432-435`); the union drives one damage call (`:1181-1204`).
- **Damage is recorded on the structure and in a notice.** `applyStructureWeatherDamage` writes `stormDamagePct`, `lastStormDamageDay` and `cause: eventId` (`src/farmbench/engine/infrastructure-assets.ts:1350-1366`) and emits `STRUCTURE_STORM_DAMAGE` with a unique notice id (`:1424-1438`).
- **Grid outages are separate and real.** Storm-event ids cut grid power and open an outage incident (`src/farmbench/engine/events.ts:1145-1180`), which is the power half of a panel operation.
- **Fire has a targeted machine path.** `fireTargetMachineId` binds the ignition to a machine and `applyMachineFireDamage` writes machine condition/resale (`src/farmbench/engine/events.ts:124-166,981-1012`).

## What is broken or missing

1. **Fire double-damages structures.** `fire` is in `STRUCTURE_DAMAGE_EVENT_IDS`, so the generic loop applies up to 40 condition points to every structure; the fire-specific block then subtracts another 25 from `state.structures[clock.day % length]` (`src/farmbench/engine/events.ts:991-1003,1055-1063`). One high-severity fire can cost every structure 40 points and one structure 65 - contradicting the comment "Structure fire damages one deterministic structure per event". WD-02.
2. **The fire's structure target is unrelated to the fire.** The machine target is resolved (`fireTargetMachineId`), but the burned structure is `day % length`, so the building that burns has no link to the ignition or to the agent's choices.
3. **No exposure set is registered.** The call passes no `structureIds` and no `fieldId`, so every structure is in the damage set for every storm/hail event (`src/farmbench/engine/events.ts:1183-1204`); see [03-hail-swath.md](03-hail-swath.md).
4. **Damaged ids are discarded.** `applyStructureWeatherDamage` returns `damagedIds` and `writeDownCents`, but the caller keeps only `.state` (`:1192-1199`), so the event record does not carry which structures it damaged or the write-down - only the later notice text and per-structure `cause`.

## Fixes

- Remove `fire` from the generic structure-damage loop (either drop it from `STRUCTURE_DAMAGE_EVENT_IDS` or skip it in the loop) and keep the targeted burn, choosing the structure from the fire incident or the ignition target's housing.
- Register an exposure set per event (field-linked structure ids for energy installations, swath-scaled) and pass it as `structureIds`.
- Persist `damagedIds` and `writeDownCents` on the event record (or a bounded event-damage list) so an event can be audited against the structures it hit.
- Positive regression: one fire damages exactly the target structure by 25 and no other; a hail event damages only in-swath structures. Negative regression: machine fire and storm outage behavior unchanged.
