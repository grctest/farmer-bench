# 4. Danger flags

`stressIsDangerous`, threshold crossings, and when warnings fire.

**Status: works, with two Medium caveats (heat rule drift; warning gating).**

## The flags

- `stressIsDangerous(index, kind)` (`src/farmbench/engine/livestock-depth.ts:300`):
  heat `index >= 80` (`HEAT_DANGER_THI`), cold `index <= -12`
  (`COLD_DANGER_WINDCHILL_C`).
- Runtime callers: `livestock-tick.ts:242`, `observe-views.ts:6278` and
  `foundation.ts:641` all call it with `'cold'`. **The `'heat'` branch has no
  runtime caller**; only tests (`tests/unit/engine/w6-livestock-environment.test.ts`,
  `tests/unit/reachable-thresholds.test.ts`) exercise it. `HEAT_DANGER_THI` is
  exported through the engine and root facets (`src/farmbench/public/engine.ts`,
  `src/farmbench/public/engine-livestock.ts`, `api-manifest.json`) but nothing
  in `src/` consumes it.
- `heatStressDanger(tMaxC, rhPct)` is the live heat flag (dynamic threshold, see
  `02-heat-index.md`), used by `herdClimateProjection` and `get_herd_status`.
- `coldDanger` comes from `stressIsDangerous(coldStressIndex(tMinC, windMs),
  'cold')`, and is computed everywhere the flag is published.

## When warnings fire

| Signal | Trigger | Where | Lead time | Enabling tool |
|---|---|---|---|---|
| `heatDanger` boolean | `heatStressDanger(tMaxC, rh)` | per-herd observation, `get_herd_status.thermal` | same day | none |
| `coldDanger` boolean | wind chill ≤ -12 | per-herd observation, `get_herd_status.thermal` | same day | none |
| Layer heat alert (medium) | forecast `tMaxC >= 32` today or next day | `observe-alerts.ts:2018` | 0–1 days | `manage_livestock action:shelter` |
| Feedlot heat alert (high) | forecast `tMaxC >= 35` within 5 days | `observe-alerts.ts:2044` | 1–5 days | `manage_livestock action:shelter` |
| Broiler heat alert (medium) | forecast `tMaxC >= 32` within 3 days | `observe-alerts.ts:3519` | 0–3 days | `manage_livestock` |
| `COLD_STRESS_DANGER` notice (high) | wind chill ≤ -12 in the Night tick | `livestock-tick.ts:309` | 0 days (after load applied) | `manage_livestock` |
| `THERMAL_SHELTERED` notice | shelter cut load this Night | `livestock-tick.ts:296` | after the fact | `get_herd_status` |

The `enablingTool` map for notices lives in
`src/farmbench/engine/observe-alerts.ts` (`COLD_STRESS_DANGER`, `THERMAL_SHELTERED`).

## What works

- Both danger bands are reachable within one season at seed 1: 33 dynamic
  heat-danger days and 48 cold-danger days.
- Hot-weather warnings arrive *before* the loss for the three species covered by
  a forecast alert, and the tick's heat penalty matches the 32 °C boundary.
- The cold danger flag is available on the same day's observation before the
  Night tick.

## What is broken or missing

- **Two heat rules disagree (Medium).** The live rule is the dynamic
  `heatStressDanger`; the fixed `HEAT_DANGER_THI` branch of
  `stressIsDangerous` is dead at runtime and produces a different answer on
  low-humidity days (seed 1: 45 of 365 days). Because `stressIsDangerous` is
  the obvious public helper, a caller or future patch could use the wrong rule.
- **Species-gated heat alerts (Medium).** Only `layer`, `feedlot` and `broiler`
  get a forecast heat alert. `dairy_cow`, `beef_cow_calf`, `sheep`, `swine` and
  `guardian_dog` get only the boolean, so a warning-seeking agent must inspect
  every herd block itself — and the boolean has no `enablingTool`.
- **No cold forecast alert (Medium).** See `03-cold-index.md`.
- **Alerts are pre-Night; the cold notice is post-Night.** Because
  `COLD_STRESS_DANGER` is pushed inside `thermalReserveForHerd` during the Night
  tick, it cannot prevent that night's damage — it can only prompt the next day.
- **Alert truncation (Low).** `selectPromptAlerts` ranks by severity and id and
  the prompt keeps a bounded slice; `layer` and `broiler` heat alerts are
  `medium`, so in a busy season they can be dropped before the agent sees them
  (`src/farmbench/providers/prompt.ts:296`).

## Fix

1. Collapse the fixed and dynamic heat rules (see F-1).
2. Give `heatDanger`/`coldDanger` an `enablingTool` (`manage_livestock
   action:shelter`) in each published herd block (F-3).
3. Extend the forecast heat-window alert to all heat-sensitive species (F-4a)
   and add the symmetric cold-window alert (F-4b).
4. Raise the heat-window alert severity from `medium` to `high` so it survives
   the prompt alert slice.
