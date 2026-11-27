# Stage 4 — Event registration

Question: do extremes register as damaging events, and do fire/breakdown paths touch structures?

## Design intent

`lat.md/events-markets.md#Events` says `createEventSystem` wires rolled events into the tick and scores response quality; `lat.md/events-markets.md#Event magnitude and breadth` bounds magnitude.

## What works (source-verified)

- `src/farmbench/engine/events.ts#createEventSystem` (`:290-648`) rolls catalog events per completed phase (`:305-340`), records triggered `EventState` rows, emits `EVENT_<ID>` notices (`:520-529`) and applies effects.
- `STORM_DAMAGE_EVENT_IDS` (`:74-77`) includes `storm`, `derecho`, `hail`, `blizzard`, `winter_storm` and `wind`; each triggered storm calls `applyStructureWeatherDamage` and `applyMachineStormDamage` (`:609-623`).
- `STORM_OUTAGE_EVENT_IDS` (`:65-71`) also auto-reports grid outages (`:582-608`) and auto-opens `power_outage` incidents (`:552-581`).
- **Fire path:** `createEventSystem` accumulates `burnedStructures` for `eventId === 'fire'` (`:460-472`) and subtracts 25 condition points from a deterministic structure per fire (`:511-519`). Breakdown events target `targetMachineId` and set machine condition to 0 (`:455-459`, `:504-510`), so they touch machines but not structures.

## What is broken / missing for an AI agent

- The fire structure write uses `{...structure, condition: Math.max(0, structure.condition - damage)}` (`events.ts:511-519`) instead of `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (`:433-445`). Resale basis (`fullResaleValueCents`) is therefore not stamped by this path, while `applyStructureWeatherDamage` does stamp it (`infrastructure-assets.ts:793`), producing two different NAV write-down paths for identical condition losses.
- `MAX_STORM_STRUCTURE_DAMAGE_PCT` is a private constant (`infrastructure-assets.ts:101`); fire uses a separate literal 25 (`events.ts:470`). No published table tells the agent the expected loss per event family.

## How to fix

- Route the fire branch through `applyStructureConditionWrite` and publish a per-event `conditionLossPct` table shared by both paths.
