# Gate 5 - Persistent

**Gate verdict: PASS** - nothing silently resets at a tick, phase or year boundary; one
history-retention gap on full depopulation.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Any layer action across day 365 -> year 1 day 1 (`end_phase`/`end_day` advance the clock). |
| Registration/availability predicate | Live at day 1. |
| Handler | Night passes and herd tick as in gates 1-4. |
| Engine mutation | `src/farmbench/engine/clock.ts#advancePhase` is a pure calendar roll: `day 365 night -> yearIndex + 1, day 1, morning`; no livestock or inventory field is touched. |
| Scheduler/Night caller | `runNightDomainPasses`; the livestock TickSystem. |
| Persisted state | Survives rollover by construction: `healthPct`, `conditionScore`, batch `shellQualityPct`/`photoperiodHours`/`moltDay`/`moltYearIndex`, `litterConditionPct`, `productUnits`, `floorEggAgeDays`, `lastEggCollectYearIndex/Day`, `disease {..., daysRemaining, controlZoneMiles}`, `quarantineUntilDay`, `vaccinations[]`, `poultryCycle.batches`, inventory lot `storageQuality { storedYearIndex, storedDay, holdingTempC? }` and `grade`. All age math is ordinal-based (`yearIndex * 365 + day`), so it spans the boundary without reset. |
| Observation/alert | Same alerts after rollover; no "new year" reset notice exists for livestock. |
| Recovery action | Unchanged across the boundary. |
| Buyer/disposal gate | Unchanged; `certificateForHerd` and standstill radii use ordinals. |
| Ledger/NAV settlement | Ledger and herd value carry across; `scoreFarmRun` reads the terminal state at any year. |
| Exact source symbol | `advancePhase`, `clockAtTick`, `DAYS_PER_CROP_YEAR` 365; `floorEggNightPatch` uses `clock.yearIndex/clock.day`; `advanceSpeciesChoresNight` `eggStoredGradeRank`/age ordinal. |
| Evidence class | source-verified (code search for day-365 resets in the layer path returned only the apiary's day-365 winter assessment, not a layer reset). |

## What is proven

- A search across `src/farmbench/engine` for year-rollover cliffs found no layer/egg reset:
  the only day-365 branch in the animal path is the apiary autumn deficit assessment
  (`src/farmbench/engine/bees-winter-storage.ts`). The crop year rolls in `advancePhase` alone.
- Egg lot age is `now - storedOrdinal`; a lot stored on day 360 is 6 days old on day 1 of the
  next year, so the 7/14/21-day cold-chain steps still fire.
- Disease `daysRemaining`, quarantine and control zone persist and continue to decrement one
  per Night across the boundary.
- A refused or contaminated egg lot stays refused into the next year: the block reads the
  persisted lot fields (`quarantined`, `grade`, `eggContaminationPct`), not a year cache.

## What is not proven / gaps

- **Depopulation history**: a full depopulation removes the herd row entirely
  (`livestock.splice(index,1)` in `depopulateFollowup`), so its movement and value history is
  lost except for a bounded `DEPOPULATION_ORDER` notice. There is no double-count risk (the
  herd is gone), but "depopulation history survives" is only true for partial depopulation.
  FB-LY-09 (Low).
- No 730-day run was executed; persistence is argued from the absence of reset code and from
  ordinal age math, not observed.
