# Stage 2 — Deadline

Question: is the freeze threshold known early enough to act, and signalled?

## What works

- **source-verified** `src/farmbench/engine/machinery.ts#isFreezingSeason(day, temperatureC?)`
  is a shared predicate: with a reading it returns `temperatureC < FROZEN_WORK_TEMPERATURE_C`
  (`2`), otherwise the calendar band `day <= 45 || day >= 330` (`machinery.ts:1520-1525`).
- **source-verified** `daysUntilFreezingSeason(day)` is published (`machinery.ts:1528-1531`)
  and returned by `lay_up_machine` in both the normal and dry-run results
  (`machinery-logistics.ts:1637, 1740`).
- **source-verified** `get_machinery_status` reports `freezing` and `freezingBasis`
  (`calendar` vs `temperature`, `tools/registry/machinery.ts:748-751`), and the field
  observation block carries a `winterisation` forecast for irrigation pipes
  (`observe-views.ts:2790-2797`).
- **source-verified** the cold-snap advisory `winterisationDue` exists in
  `engine/calibration.ts` and is documented as advisory with no settlement consumer
  (`lat.md/machinery-labor.md:130-132`).

## Gaps

- **source-verified** no alert or named deadline announces the lay-up window ahead of time.
  `namedDeadlines` (`observe-alerts.ts:590-789`) has no machinery entry, `NAMED_DEADLINE_HORIZON_DAYS`
  is 60 days, and `environmentalReadinessAlerts` (`observe-alerts.ts:1168`) has no lay-up alert.
  The only countdown is inside a lay-up call the agent must already make.
- **source-verified** the calendar band is misaligned with the season. In the March-to-February
  crop year (`core/calendar.ts:15-17`), `day <= 45` is Mar 1–Apr 14 and `day >= 330` is
  Jan 24–Feb 28: the band is Jan 24–Apr 14 and excludes November–December, the coldest part of
  the year. `seasonForRunDay` calls Dec–Feb winter (`calendar.ts:136-149`). On day 1 the
  countdown returns `0`, i.e. "freeze now" in March.
- **source-verified** the automatic Night pass gates on `isFreezingSeason(clock.day)` with no
  temperature (`machinery-system.ts:2445`), so it runs on warm calendar days and misses cold
  November–December days, while cold exposure (`machinery-system.ts:2590`) is temperature-driven.
- **source-verified** three freeze tests disagree: calendar band, daily-mean `< 2 °C`, and the
  observation's daily-min `< 0 °C` (`observe-views.ts:2806-2808`).
- **source-verified** the `NOT_REQUESTED` notice is inside the freezing branch and unreachable
  while `automatic = true` (`machinery-system.ts:2443-2459`), so even the "you must request"
  signal never fires.

## Fix

- Emit a `WINTER_LAYUP_DUE` alert/deadline from the observation tail when the freezing window
  is within the 60-day named horizon, with the exposed machine count and
  `lay_up_machine` as the enabling tool.
- Align the calendar band with the Dec–Feb season (or derive the deadline from the Ames weather
  normal) and make `daysUntilFreezingSeason` return a meaningful positive count in October–
  November.
- Use one temperature-aware predicate for the lay-up pass, cold soak, status and observation
  (see `findings-and-fixes.md` M3/M7).
