# Stage 5 - Creep zones

Goal: `assessCreepZone` gives young stock feed access and shelter, and warming a creep zone reduces losses.

## What works

- `livestock-ration.ts#assessCreepZone(creepZoneWarmed, pigletsBorn)` returns `CREEP_OK` with zero loss when warmed, otherwise `CREEP_CHILLED` with `max(1, ceil(pigletsBorn * 0.25))` head lost and a readable note.
- The Night tick applies it for swine when creep is due: head loss, +1 health penalty and a notice.
- `manage_livestock action=microclimate creepZoneWarmed=true` is persisted and charged (2,000 cents when changed), so a warmed zone is a real state mutation that the next tick reads.

## What is broken or missing

- **Tracked cohorts are ignored.** `creepDue` is `calvedSwine || daysSinceBirth <= 21`; a swine herd with `colostrum.newborns = 5` and no `daysSinceBirth` never reaches the creep assessment, even though the alert recommends warming the zone. See CN-02.
- **Warmth is herd-wide and unbounded.** `creepZoneWarmed` is a single boolean with a one-time 2,000-cent fee, no capacity and no per-cohort limit; one call protects every piglet on the farm forever, with no daily energy cost or power gate. See CN-05.
- The head fallback is again the whole herd (`newbornHeadFor(herd, herd.head)`), so a chilled creep on a large herd can remove 25% of adult swine.
- Creep warmth is not visible in `get_herd_status` (CN-09), so the agent cannot verify it before the farrowing night.

## Evidence

`src/farmbench/engine/livestock-ration.ts#assessCreepZone` (692-716),
`src/farmbench/engine/livestock-husbandry.ts` (470-482),
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (1195-1280).
