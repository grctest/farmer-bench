# Stage 1 - Orientation: can the agent see bloom, nectar window and alerts?

Verdict: **PARTIAL**. The reads exist and are dispatched, but the calendar they
publish is on the wrong day basis and the apiary quality read has no nectar
blackout field.

## What the agent can call

- `get_apiary_quality` is registered in
  `src/farmbench/tools/registry/foundation.ts` (entry at 189, handler at
  1123) and implemented by `apiaryQuality` (`foundation.ts` 757). Per colony it
  returns grade, moisture/purity, buyer standing, extraction quote, health,
  population, honey kg, mite level, queen status, feed ETA, withdrawal state,
  placement, split readiness/blockers, winter risk, geography basis, dearth
  ticks, `inBloom`, water, `forageIndex`, `varroaSeasonFactor` and mite
  dynamics.
- `manage_bees action=inspect` returns each colony with
  `projection: apiaryObservationProjection(entry, state)`
  (`registry-livestock-bees.ts` 186-199), which includes `nectarWindow`,
  `nectarBlackout` and `cutBlackoutUntilDay`.
- The observation apiary blocks publish `inBloom`, a per-window
  `bloomCalendar` with `startDay`/`endDay`/`active`, a field `nectarWindow`
  with `cutBlackoutUntilDay` and `enablingTool`, and `forageIndex`
  (`observe-views.ts` 3751, 3802, 3808-3827; `fieldNectarWindow` 585-626).
- Alerts are real: `apiaryAlerts` (`bees.ts` 854-978) is merged into the
  observation tail (`observe-views.ts` 4414) and emits a bloom-window warning
  (856-863), water, health, mite, smoke, siting, queen, feed, withdrawal,
  dearth and split alerts, several with `enablingTool`.

## What is broken for an agent

1. `inBloom` and every published `bloomCalendar` day come from
   `(month - 1) * 30 + day` (`bees.ts` 691-692; duplicated at
   `observe-views.ts` 3815-3816), while the run calendar is March-to-February
   with real month lengths (`core/calendar.ts` 31-34, 117-151). The dates the
   agent reads are therefore about 59 days later than the true run day of each
   bloom window. Full evidence: F33-01.
2. `get_apiary_quality` has no `nectarBlackout`/`cutBlackoutUntilDay` field;
   the blackout is only visible on the field `nectarWindow` or the
   `manage_bees inspect` projection. An agent that only polls the documented
   quality read can miss that a mown field is in dearth.
3. The `apiaryObservationProjection` used by `inspect` never applies the
   calendar: it passes `bloomActive: input.bloomActive ?? true`
   (`apiary-quality.ts` 1210-1211), so the projection can report a bloom on a
   day `apiaryBloomActive` rejects. See F33-06.

## Fix

- Convert both directions through `runDayFromCalendarDate` /
  `calendarDateFromRunDay` (`core/calendar.ts` 117-151) instead of flat 30-day
  months (F33-01).
- Add `nectarBlackout`, `cutBlackoutUntilDay` and the resolved window days to
  `get_apiary_quality` output from the same projection used by observation.
- Pass the calendar result into `apiaryObservationProjection` (F33-06).
