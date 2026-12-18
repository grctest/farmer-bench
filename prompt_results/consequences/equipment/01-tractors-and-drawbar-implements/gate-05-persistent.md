# Gate 5 - Persistent

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days; 730-day reasoning for year-boundary claims. No probe
authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Any work/upkeep/failure action, then `end_day`/`advance_one_day` across the year boundary. |
| Registration/availability predicate | Clock transitions only; no tool rewrites machinery state at rollover. |
| Handler | `engine/clock.ts#advancePhase`; Night passes. |
| Engine mutation | No rollover mutation of machinery: `advancePhase` only advances `{yearIndex, day, phase, ticks}` when day 365 ends. |
| Scheduler/Night caller | Every phase tick. |
| Persisted state | Condition, engineHours, odometerKm, lastServiceEngineHours, calibrationDays (absolute ordinals), fuelTankL/fuelGrade/winterDiesel, layUpYearIndex/layUpThroughYearIndex/laidUp, coldExposureCount/lastColdExposure*, outOfService/readyTick, spill, lastFireEventId; field compaction/deepCompaction/rootingDepthCm/residue/weedSeedbank/seedbed stamps/lastTillageYearIndex/lastTillageDay; ledger repair debt. |
| Observation/alert | `get_machinery_status`, `get_soil_report`, calibration notices (ordinal math keeps them correct after rollover). |
| Recovery action | Same recovery tools in the new year. |
| Buyer/disposal gate | Sale/auction in the new year prices the persisted condition/hours. |
| Ledger/NAV settlement | Ledger postings persist; `computeNav` reads persisted resale. |
| Exact source symbol | `engine/clock.ts#advancePhase`; `machinery.ts#machineLaidUpForYear`; `calibration.ts#calibrationOverdue`; `soil-grading.ts#soilGradingQualityFactor`. |
| Evidence class | source-verified |

## Required proof

- No silent reset: the year rollover is a pure clock update; nothing in the
  machinery domain rewrites condition, hours, odometer, calibration, service
  clocks, fuel grade, lay-up, compaction, deep compaction, rooting depth,
  residue or weed seedbank on `yearIndex + 1`.
- Calibration ordinals are absolute (`dayOrdinal(yearIndex, day)`), so a
  stamp from year N is correctly overdue in year N+1 after its interval.
- `coldExposureCount` is deliberately year-scoped: the count restarts when
  `lastColdExposureYearIndex !== clock.yearIndex`, which implements the
  published six-night annual cap rather than healing damage.
- `machineLaidUpForYear` is year-scoped (`layUpYearIndex === yearIndex`) while
  `layUpProtectionActive` also accepts `layUpThroughYearIndex >= yearIndex`:
  in year N+1 the machine is schedulable again but still cold-protected and
  still occupying the shed slot for free (F-01-01).
- `deepCompaction` is persisted at 100% across the boundary: the advertised
  90%/year carry (`DEEP_COMPACTION_ANNUAL_PERSISTENCE`) is only an advisory
  alert (`deepCompactionCarryoverAlerts`), while harvest settlement reads the
  raw persisted value (F-01-11). Nothing heals it silently, but the observation
  understates what settlement uses.

## Year-boundary assertions (source-derived, not executed)

1. Condition/engineHours/odometer/calibration/service clocks are unchanged by
   day-365 -> day-1.
2. A machine laid up in year N is not counted as laid up for capacity in year
   N+1 (`machineLaidUpForYear` false) yet takes no cold loss and no second
   8,500c charge (`layUpProtectionActive` true).
3. `deepCompaction` and `rootingDepthCm` persist and still price the next
   harvest through `soilGradingQualityFactor`.

## Verdict: PASS with two named scoping defects (source-verified)

Persistence is real (no reset), but lay-up cover and deep-compaction disclosure
are not scoped the way their own predicates claim.
