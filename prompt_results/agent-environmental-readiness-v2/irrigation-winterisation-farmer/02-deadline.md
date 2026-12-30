# 02 — Deadline: `WINTERISATION_DEADLINE_DAY` and overdue tracking

**Verdict: works.** The deadline is a real published constant with a correct off-by-one
boundary, tracked per field, surfaced in every status read, and the burst condition is gated on
it. It is a **hard deadline for the burst**, not a hard block on the action: a late
winterisation is still accepted (costs the same 6,000 c) and stands the burst down.

## Anchor and boundary

- `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY = 280` (line 1032).
- `src/farmbench/engine/water-rights.ts#winterisationStatus` (line 1062):
  - `winterised` requires `winterisedYearIndex === yearIndex` **and**
    `(winterisedDay ?? 0) <= day` — a stamp from a previous crop year does not carry over.
  - `overdue` is `!winterised && day > WINTERISATION_DEADLINE_DAY` — day 280 itself is not
    overdue, day 281 is.
  - `dueDay` is always `280`.

Runtime probe (`pure.winterisationStatus`, `deadline` in
`probes/probe-winterisation.seed1.out`):

| Input | Result |
|---|---|
| unmarked, day 280 | `{ winterised: false, overdue: false, dueDay: 280 }` |
| unmarked, day 281 | `{ winterised: false, overdue: true, dueDay: 280 }` |
| stamped day 275, checked day 280 | `{ winterised: true, overdue: false }` |
| stamped year 0, checked year 1 day 281 | `{ winterised: false, overdue: true }` |
| stamped day 300, checked day 290 | `{ winterised: false, overdue: true }` |

## Enforcement and visibility (seed 1)

- `get_winterisation_status` day 280 → `overdue: false, daysUntil: 0`.
- `get_winterisation_status` day 281 → `overdue: true, daysUntil: 0`, `enablingTool: winterise_irrigation`.
- `get_observation` → `infrastructure.winterisation.dueCount` flips 0 → 1 at day 281 (subject
  to F-04: it is not gated by `hasIrrigationSystem`).
- Alert fires from day 266 (`daysToWinterisation <= 14`): severity `medium`, message quotes
  day 280, 65,000 c and 21 days out of service; after day 280 the severity is `high` and the
  copy adds `(overdue)`. Anchor: `src/farmbench/engine/observe-alerts.ts#winterisation` alert
  block (lines 1516–1555).
- `winterise_irrigation` at day 285 (overdue) returns `OK` with
  `warnings: ["winterisation_overdue:complete_before_the_next_freeze"]` and still stamps the
  field; the same night does not burst (`runtime-probed`, `lateWinterise.noticesAfterNight: 0`).
- `manage_water_ops action:pivot` at day 281 returns the explicit warning
  `winterisation_overdue:pivot_service_does_not_winterise; hard-freeze deadline day 280` with
  `enablingTool: winterise_irrigation` (`runtime-probed`, `pivotService`).

## What works

- The deadline is real, crop-year scoped, and enforced where it matters (the Night burst check
  requires `overdue` plus a cold snap — see [04-cold-snap.md](04-cold-snap.md)).
- The warning arrives 14 days early, then escalates to overdue severity; it is only raised for
  fields with a real system.
- A late winterisation is accepted and still protects; `winterisationStatus` computes
  `winterised` from the stored day, so no retroactive penalty is applied.

## Gaps

- **F-04** (see [findings-and-fixes.md](findings-and-fixes.md)): the observation `dueCount` is
  ungated, so a dryland farm shows one overdue field after day 280.
- No tool publishes a **countdown to the next freeze** from the same field weather the burst
  rule reads; the observation only publishes today's `forecastMinC` / `freezeRiskTonight`
  (`observe-views.ts#winterisationFreezeForecast`). That is adequate for a day-ahead decision
  but not for planning the whole close-out window.
- The deadline constant is not referenced in `lat.md/tool-catalog.md`; `lat.md/land-water.md`
  does name `WINTERISATION_DEADLINE_DAY` and `winterisationStatus`. (`doc-verified`.)

## How to fix

No blocking fix. F-04's `hasIrrigationSystem` gate is the one correctness change; optionally
publish `daysUntilNextFreeze` from `winterisationFreezeForecast` and add the three new tools
to the `lat.md` tool catalogue (F-07).

