# Stage 5 — Advance

Question: drive `advanceAllZones`; does each planted zone advance once per tick, with none skipped or double-stepped?

## What the source shows

- `advanceAllZones` (`src/farmbench/engine/crop-zones.ts:863`) maps every zone through `advanceZoneTick` exactly once. `advanceZoneTick` returns the zone unchanged when there is no stand or the stand already failed (`crop-zones.ts:733`).
- Live caller: the agronomy system, once per phase tick, over croppable zones only (`src/farmbench/engine/agronomy.ts:2078-2128`). `gddScale: 0.25` splits the day's GDD across four phases, matching the whole-field cadence.
- The result is merged back by id: `field.zones.map(zone => advancedZones.get(zone.id) ?? zone)` (`agronomy.ts:2128`), so no zone is dropped or applied twice.
- Night chilling is credited through `nightChillHoursForSoilTemp` when the phase is night and the stand is vernalizing (`crop-zones.ts:866-884`), matching `lat.md/crops.md#Crop development`.
- Kill gates are shared with the whole-field path through `evaluateCropKillGates` (`crop-zones.ts:748-780`).

## Gaps

- Zones outside the croppable set (headland remainder) never advance; that is correct, but the agent cannot tell from observation which zones are croppable.
- The drought kill needs a `quality.waterQuality` the agronomy tick does not supply (`crop-zones.ts:686-694` doc comment), so zoned stands can only die of drought through frost/heat/water channels that are forwarded.

## Verdict

**PASS** for exactly-once advancing: one call per zone per tick, no double-step, failed/fallow zones held unchanged.
