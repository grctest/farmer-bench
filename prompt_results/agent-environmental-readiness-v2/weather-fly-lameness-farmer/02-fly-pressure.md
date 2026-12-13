# Stage 2 - Fly pressure

`programmePenalties`, hot months and fly-strike penalties.

## What works

- Fly-season is a real temperature gate: `isFlySeason(tMaxC)` and the
  per-year window `flyWindowId(yearIndex, tMaxC)`
  (`livestock-husbandry.ts:839-846`).
- An unmanaged ruminant herd in fly season does not take the legacy quiet
  path (`unmanagedFlySeason`, `livestock-husbandry.ts:251-280`) - it is charged
  fly-strike health penalty and species fly mortality
  (`programmePenalties`, `livestock-husbandry.ts:889-903`).
- Fresh fly control (within `FLY_WINDOW_DAYS`) suppresses the penalty, and a
  shorn sheep pays a reduced penalty (0.15) with no fly mortality
  (`livestock-husbandry.ts:896-902`).
- The action is exposed and priced: `manage_livestock` parasite actions
  (`registry-livestock-parasites.ts`), with the observation notice naming
  `manage_livestock action=fly_control`.

## What is broken or missing

1. **A footbath-only programme suppresses the fly-strike and lice/mange
   hazards.** `dip_footbath` writes a `parasiteProgramme` containing only
   footbath stamps (`registry-livestock-parasites.ts:219-227`). `herdDiscipline`
   then sees `programme !== undefined` and never enters the unmanaged fly
   branch (`livestock-husbandry.ts:384-425`), while `programmeActive` is false
   because it only counts FEC/drench/fly-control stamps
   (`livestock-husbandry.ts:385-391`). Inside the managed branch the fly block
   and the housing-check block are gated on `programmeActive`, so one
   1,000-cent footbath removes the fly-strike penalty/mortality and the
   lice/mange penalty for the season - and also removes the "call fly_control"
   notice. Severity: High.
2. **Fly season is one day's maximum.** `isFlySeason` uses today's `tMaxC`, so
   a single hot day opens the season and a single cool day closes it; there is
   no trailing heat window.
3. **The window id is year-scoped only.** `flyWindowId` is
   `FLY-<year>-summer|off`, so control applied once satisfies the window check
   for the rest of the year regardless of when the hot spell actually occurs.

## Fixes

- Gate only the relief on programme stamps, not the hazard: run the fly and
  housing-check hazard whenever the control stamp is stale
  (`unmanagedFlySeason || programmeActive`, and read `flyControlDay` /
  `housingCheckOrdinal` directly). Alternatively keep the footbath stamp on its
  own seam and do not create a parasite programme from it.
- Derive fly season from a multi-day heat window (or accumulated degree days)
  and publish the window.
