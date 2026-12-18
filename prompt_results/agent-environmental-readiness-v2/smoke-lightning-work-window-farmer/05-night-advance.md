# Stage 5 - Night advance

## What works (source-verified)

- `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` caches the
  *upcoming* day (day+1, rolling into the next year) because the clock advances
  before systems run and morning reads must see the day about to be worked
  (`work-windows.ts:148-186`; `lat.md/weather.md#Work windows`).
- It is called from the shared Night domain passes in
  `src/farmbench/engine/labor-system.ts#runNightDomainPasses:540-543`, which run
  on both hired-crew and owner-only farms (`labor-system.ts:623-644`,
  `:1172-1175`).
- The seam is an optional `extendedSystems` record, canonically omitted when
  absent, so an absent seam gives neutral reads rather than a crash
  (`work-windows.ts:71-81`, `:195-213`).
- It is enabled by default on the first tick with the run seed
  (`src/farmbench/engine/weather.ts#createClimateSystem:1342-1347`), and the
  labour status, alerts and weather block all read the same cache rather than
  re-deriving weather (`workforce.ts:1295-1309`, `work-windows.ts:364-409`,
  `observe-views.ts:2312-2318`).
- During an active wildfire-smoke event the cached index is carried at
  `max(today, previous)` (`work-windows.ts:166-178`), so a multi-day event stays
  closed.

## Gaps for an agent

- The cache is a single day with no bounded history, so the agent cannot see
  that yesterday was closed or that a closure recurs (old L1, Low).
- `enableWorkWindows` still defaults to the literal `'farmbench'` seed
  (`work-windows.ts:129`); every session path passes the real seed, but a
  custom caller would silently desynchronise the cache (old L2, Low).
- The tool read labels the clock day rather than the cached day, and the cache
  carries no restart delay in that payload (P18-M2, Low).
- The cached smoke index can outlive a wildfire event's expiry until the next
  Night pass, and the observation `workWindow` block shows `open/OK` when the
  seam is absent, so absence is indistinguishable from a genuinely open window
  in that block.

## Verdict

**Functional**: the window advances one day at a time, rolls the crop year and
keeps alerts, labour status and observation in sync. It does not provide
history or an outlook.
