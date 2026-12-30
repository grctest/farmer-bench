# 5. Creep zones

Scope: `assessCreepZone`, young-stock feed access and shelter.

## What works

- **The assessment is real.** `src/farmbench/engine/livestock-ration.ts#assessCreepZone`
  (line 688) returns `CREEP_OK` with zero loss when the creep zone is warmed,
  and `CREEP_CHILLED` with `pigletLossHead = max(1, ceil(pigletsBorn * 0.25))`
  plus the "crushed and starved" note when it is not. Direct probe:
  `assessCreepZone(false, 10)` → 3 head.
- **The farrowing tick applies it.** `herdDiscipline`
  (`src/farmbench/engine/livestock-husbandry.ts`, lines 464–476) sets
  `creepDue` for `swine` when `calvedSwine` is true or `daysSinceBirth <= 21`,
  uses `newbornHeadFor(herd, herd.head)`, subtracts up to `pigletLossHead`
  from head and adds 1 health point. The existing test
  `tests/unit/engine/livestock-husbandry-reproduction.test.ts` "unwarmed creep
  zones lose piglets at farrowing" passes.
- **The toggle is priced and reachable.**
  `manage_livestock action=microclimate creepZoneWarmed: true|false` validates
  the boolean, charges 2,000c when it changes, and writes
  `herd.creepZoneWarmed` (`registry-livestock-husbandry.ts`). Dispatcher probe:
  `OK`, `feeCents: 2000`, state mutated; a non-boolean string was rejected with
  `VALIDATION_ERROR`.
- **Runtime contrast confirms it is not cosmetic at farrowing.** With a piglet
  cohort at day 0–6: unwarmed creep lost 3 head and 1 health; warmed creep lost
  0 (probe of the live `createLivestockSystem` tick on `--seed 1`).

## What is broken or missing for an AI agent

- **The protection is inert after day 7 (tracked cohorts).** The assessment and
  `creepDue` advertise a 21-day window, but `advanceHerdForTick` only overrides
  `disciplineHerd.daysSinceBirth` with the newborn age while
  `newbornAgeDays <= 7` (`src/farmbench/engine/livestock-tick.ts`). At day 8 the
  dam's age (~300 days) is used, so `creepDue` is false. Runtime probe:
  - offset 1/3/6: unwarmed loses 3 head with `no creep warmth` notice;
  - offset 8/12: unwarmed and warmed both lose 0, no notice, same health.
  This is the [High] "inert creep zones for tracked cohorts" caveat still
  present in the current tree.
- **Untracked fallback is the whole herd.** `newbornHeadFor(herd, herd.head)`
  falls back to every animal in the herd when no `newbornHead`/colostrum exists,
  so on the farrowing night the creep penalty is `ceil(herd.head * 0.25)` rather
  than a litter-sized number (the pre-existing `newbornHead` is not yet written
  on that tick). With a 10-sow herd that is 3 head, not 25% of the litter.
- **Warmth is a one-time 2,000c flip.** `feeCents` only charges when the boolean
  changes; there is no per-phase energy, labour or equipment cost for keeping a
  creep lamp on all year, and no species gate prevents lighting the creep zone
  for cattle.
- **Welfare treats an unset creep zone as adequate.** In
  `src/farmbench/engine/livestock-welfare.ts`,
  `creepAdequate = !facilityDefaults.creepZoneWarmed || herd.creepZoneWarmed !== false`;
  `undefined` is "not false", so a herd that has never set a creep zone scores
  full facility points. The only way the agent sees the gap is the `unheated
  creep zone` issue when it explicitly set `false`.
- **No creep readout in observation or `get_herd_status`.** There is no
  `creepZoneWarmed` field in `get_observation` or the `get_herd_status` payload;
  the only signal is the welfare sub-score.
- **Piglet access to feed/shelter is not modelled.** `assessCreepZone` only
  takes a boolean and a head count; there is no feed-access or creep-feeder
  mechanic, so "young-stock feed access and shelter" is only a warmth flag.

## How to fix it

- Carry the newborn age into `herdDiscipline` as a separate input (from the
  persisted `lastFarrowing*` stamp) and compute `creepDue` from that age
  (`<= 21`), not from `daysSinceBirth` after the 7-day cold-wet override.
- Pass the litter (`birthGain`) on the calving tick instead of falling back to
  `herd.head`, and cap the per-tick loss to the current piglet cohort.
- Charge a recurring creep energy/labour cost (per phase or per day while
  `creepZoneWarmed` is true and the herd has a litter) and gate the toggle by
  species/housing in `microclimateLivestock`.
- Publish `creepAdequate` and `creepZoneWarmed` in the herd observation, and
  treat `undefined` as inadequate when `facilityDefaults.creepZoneWarmed`.
- If "feed access" is meant, add a creep-feed field that scales piglet feed
  sufficiency rather than reusing the single boolean.

## Evidence

- Source: `src/farmbench/engine/livestock-ration.ts#assessCreepZone`,
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline#newbornHeadFor`,
  `src/farmbench/engine/livestock-tick.ts` (`disciplineHerd`, `calvedSwine`),
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
  (`microclimateLivestock`), `src/farmbench/engine/livestock-welfare.ts`,
  `src/farmbench/tools/input-schema-fallbacks.ts` (`creepZoneWarmed`),
  `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
  `lat.md/tool-domains.md`.
- Runtime: `assessCreepZone` probe; live-tick probe at day offsets 1, 3, 6, 8,
  12; dispatcher probe of `creepZoneWarmed: true` and validation rejection of a
  string; farrowing unit test (pass).

## Stage verdict

**Partial.** The creep zone is live and consequential at farrowing and for the
first week, but its advertised 21-day young-stock protection becomes inert for
a tracked cohort after day 7, and its visibility/cost model is weak.
