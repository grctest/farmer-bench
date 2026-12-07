# Stage 5 - Alerts and Night effects

Goal: compare `speciesChoreAlerts`, `get_species_status` and observation,
then trace `advanceSpeciesChoresNight` and every caller.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Alerts merged into observation (`observe-views.ts:3405`); projection in `speciesChoreView` (`:4129-4132`) |
| Reachable | Pass | Night pass runs in the labor system Night domain (`labor-system.ts:514`) |
| Executed | Pass | `advanceSpeciesChoresNight` maps herds and inventory (`species-husbandry.ts:928-1072`) |
| Effective | Partial | Litter decay, brooder expiry and egg cold chain run; missed-chore notices skip never-performed chores (`:983-991`) |
| Observable/recoverable | Partial | Projection caps at 8 rows (`:768`, `:782`) |
| Settled/durable | Pass | Notices and inventory grades persist |
| Repeatable/economical | Partial | Notice ids are day-unique; no economic settlement in this pass |

## Trace

- Night caller: `runNightDomainPasses` -> `advanceSpeciesChoresNight(next, clock)`
  (`labor-system.ts:514`). `runNightDomainPasses` is used by
  `createLaborSystem` for owner-only and hired-crew farms alike, so the pass
  is not owner-gated.
- Engine mutation (`species-husbandry.ts:936-1071`):
  - Poultry litter decays by 2/night; below 40% applies -2 health.
  - `brooderTempC` is removed once the brooder interval elapses.
  - Missed-chore notices when `daysSince >= interval` and on the interval
    multiple; `collect_eggs` uses `daysSince === 1`.
  - Egg inventory grade steps down on warm or stale storage with a
    `EGG_COLD_CHAIN`/`EGG_STALE` notice.
- Persisted state: `speciesDetail`, `healthPct`, `inventory`, `notices`.
- Observation: `speciesChoreAlerts` recomputes due rows from stamps.

## Findings

- S5-1 (Medium) Never-performed chores never produce a `SPECIES_CHORE_MISSED`
  notice because `lastChoreOrdinal` is undefined and the loop `continue`s
  (`species-husbandry.ts:983-984`). Due alerts still fire, but the Night
  record of neglect is silent for the most neglected herds.
- S5-2 (Medium) `MAX_SPECIES_CHORE_PROJECTION` truncates the structured due
  list to 8 while the `due` count is unbounded, so a multi-herd farm cannot
  see every chore in `speciesChoreView`.
