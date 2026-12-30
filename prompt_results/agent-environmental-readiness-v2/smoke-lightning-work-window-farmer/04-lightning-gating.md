# 04 — Lightning gating

## Scope

Does lightning probability actually close the window for harvest and crew safety?

## Source verification (`source-verified`)

- `src/farmbench/engine/work-windows.ts#LIGHTNING_BASE_PROBABILITY` is `0.06`.
  `workWindowForDay` doubles it on summer days 120–260 and cuts it to `0.4x`
  elsewhere, drawing on the independent `weather.ops/bernoulli` stream.
- A lightning day sets `lightningWindow: true` and `restartDelayHours: 2`.
- `assessWorkWindow` returns `LIGHTNING_WINDOW` for spray, harvest and outdoor
  before the smoke branch (lightning takes precedence) and forces
  `status: 'closed'`.
- `workWindowBlock` refuses `spray_field` / `harvest_field` with
  `WORK_WINDOW_CLOSED` and `reason: LIGHTNING_WINDOW`; the scheduler resume gate
  holds with `LIGHTNING_WINDOW` and computes `resumeAfterTick` from
  `restartDelayHours` (`src/farmbench/engine/scheduler/carry-over.ts`
  `autoResumeDecision`, lines ~685–710).
- Night work is gated by `workWindowGateForOrder(state, 'night_work')` in
  `src/farmbench/engine/labor-system.ts` (line 611).
- `src/farmbench/engine/workforce.ts#workWindowLabourStatus` publishes the
  outdoor gate for crew reads.

## Runtime probe (`runtime-probed`)

Seed `1`, day 145 (`smoke=17`, `lightning=true` — a lightning-only closure):

- `manage_work_windows action=read` → all three verdicts `closed`, `reasons:
  ["lightning"]`, `code: LIGHTNING_WINDOW`, alert `workwindow:lightning`.
- `get_observation` → `weather.lightningWindow: true`, alert
  `workwindow:lightning` (`severity: high`, `enablingTool: manage_work_windows`).
- `spray_field` → `PRECONDITION_FAILED`, `code: WORK_WINDOW_CLOSED`,
  `reason: LIGHTNING_WINDOW`, `restartDelayHours: 2`.
- `harvest_field` → the same `LIGHTNING_WINDOW` refusal.
- `get_spray_stop_status` → `workWindow.spray: { status: closed,
  code: LIGHTNING_WINDOW }`.
- Day 136 (`smoke=69`, `lightning=true`) yields `code: LIGHTNING_WINDOW` with
  `reasons: ["lightning", "smoke:69"]`: lightning wins the code, smoke is kept
  in the reasons list.
- Frequency: 24 lightning days in seed 1 year 0 (6.6%), consistent with the
  summer-weighted base probability (≈22 expected); 16 fall in the spray season.

## What works

- Lightning is a real seeded driver (`bernoulli` on its own stream) and closes
  spray, harvest and outdoor verdicts.
- The refusal names the delay (`restartDelayHours: 2`) so the agent can compute
  when work reopens.
- Lightning takes precedence over smoke in the verdict code.

## What is broken or missing

1. **In-flight and queued orders still progress on a lightning day (High).** The
   same scheduler gap as smoke: `workWindowGateForDispatch` is only consulted on
   resume, not in the active-order and queued-dispatch loops
   (`src/farmbench/engine/scheduler/index.ts`). A lightning day does not pause an
   active harvest.
2. **`workWindowForecast` does not publish lightning probability, only the
   boolean-derived verdict** for three days; a probability band is not exposed
   so the agent cannot distinguish a near-threshold day (Low).
3. **`manage_work_windows` read omits `restartDelayHours` (Low).** It is only
   visible in the refusal payload, not in the morning read, so a planning agent
   must trigger a refusal to learn the 2-hour delay.
4. **`restartDelayHours` is a hard 2 for every lightning day (Info).** No tie to
   the number of lightning strikes or the time of day; calibrated as a flat
   provisional constant. Not a blocker for the operational loop.

## How to fix it

- Use the same scheduler loop enforcement fix as smoke (pause `active` and hold
  `queued` orders when `code !== 'OK'`), and surface a
  `WORK_ORDER_PAUSED`/`LIGHTNING_WINDOW` notice with the gate's `enablingTool`.
- Add `restartDelayHours`, `lightningProbability` and `threshold` to the
  `manage_work_windows` read payload and `weather.workWindow` block.
- Optionally expose the next-day lightning band on `workWindowForecast`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **lightning gating works on new bookings and resumes; in-flight
  orders are not held**

