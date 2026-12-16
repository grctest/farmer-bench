# Findings and fixes - bloom calendar

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. `apiaryBloomActive` converts month/day with flat 30-day months and no March offset

- Evidence: `src/farmbench/engine/bees.ts#apiaryBloomActive` (lines 686-696):
  `start = (startMonth - 1) * 30 + startDay` compared to the March-based run day.
  The calendar's real months (28-31 days) and March start mean April 15 maps to
  run day 105 instead of 46.
- Impact: every wildflower window is ~58-59 days late, so nectar flow is credited
  out of phase with both the calendar rows the agent sees and crop bloom.
- Fix: convert with `runDayFromCalendarDate`/`monthDayToOrdinal` from
  `src/farmbench/core/calendar.ts`, handle wrap-around on absolute days, and add a
  unit test for April 15.

## Medium

### M1. Mowing a blooming cash crop cannot stamp the nectar blackout

- Evidence: `bloomBonusForField` reads `cutOrdinal` from `lastForageCutDay`,
  written only by the forage enterprise (`src/farmbench/engine/forage.ts`);
  mow/termination of a bloom crop does not write it. The prompt's caveat
  records this.
- Fix: stamp a generic last-bloom-removal ordinal in
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` for any
  mowing/termination and read it in `bloomBonusForField`.

### M2. Bloom calendar is hard-coded rather than catalog-backed

- Evidence: `APIARY_BLOOM_CALENDAR` is a source constant, while the apiary
  catalog is the registered data authority for the season.
- Fix: move the calendar rows into `src/farmbench/catalog/data/apiary/apiary.json` and load them, keeping the source constant as the validated default.

## Low

### L1. Bloom bonus linkage is not shown per hive

- Fix: project each colony's linked field and the current bloom multiplier in
  `get_apiary_quality`.

### L2. Blackout is binary for 45 days

- Fix: grade the dearth by days since the cut with regrowth recovery.

## Checked and working

- `APIARY_BLOOM_CALENDAR` is loaded and used by the colony tick.
- `apiaryBloomActive` is consulted in forage/honey gain.
- `bloomBonusForField` reaches the daily nectar-flow path and a forage cut really triggers a 45-day dearth.
- `BLOOM_CROPS` are real catalog crops with flowering stages.
- Harvest, grade, buyer gates and settlement are live tools.
