# Stage 2 — Plan fanout

Question: drive `planPlantFanout` and `planHarvestFanout`; do they enumerate every zone with no skips or duplicates?

## What the source shows

- `planPlantFanout` (`src/farmbench/engine/zone-fanout.ts:199`) maps `[...new Set(targetIds)]`, so each requested zone appears exactly once; unknown ids return `ZONE_NOT_FOUND`, otherwise `validateZonePlant` decides ok/skip with a code and detail (`zone-fanout.ts:223-272`).
- `planHarvestFanout` (`zone-fanout.ts:276`) has the same dedupe and returns `ZONE_NOT_FOUND`, `ZONE_NOT_MATURE`, `ZONE_FAILED`, `ZONE_PHI_BLOCKED` per zone (`zone-fanout.ts:302-349`).
- Both apply the croppable-acre gate first and, when it fails, return a skip line for **every** target (`zone-fanout.ts:204-221`, `283-300`).
- Live callers: `src/farmbench/tools/registry-work-order-planting.ts:1884` and `src/farmbench/tools/registry-work-order-harvest.ts:702`.

## Gaps

- `planPlantFanout` passes `fieldId: 'fanout'` into `validateZonePlant` (`zone-fanout.ts:234`), so any validation message that embeds the field id is misleading to the agent.
- The plans are advisory at booking time: they are not persisted, and the gate can change between booking and completion (see `04-plant.md` / `07-settlement.md`).

## Verdict

**PASS** for enumeration: every target is visited once, skips are explicit lines with codes, and no zone is omitted or duplicated.
