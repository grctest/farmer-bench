# Findings and fixes - smoke, lightning, work window

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium

### M1. Smoke index is a uniform random draw, not a smoke model

- Evidence: `src/farmbench/engine/work-windows.ts#workWindowForDay` draws
  `uniform(seed,'weather.ops',day,coordinate,0)` and rounds to 0-100; no weather,
  wind, drought or fire input feeds it (only an active `wildfire_smoke` event
  overrides in `assessWorkWindow`).
- Impact: with `SMOKE_RESTRICT_INDEX = 55`, 45% of all days are closed
  regardless of conditions; closures are random, so an agent cannot learn or
  plan around them. The prompt's caveat names this.
- Fix: derive the index from state - drought regime, wind speed/direction, an
  active or nearby fire event, and season - with a bounded seeded residual; add
  a band test for the annual closed-day share.

### M2. Public spray verdict ignores field trafficability

- Evidence: `src/farmbench/tools/registry/work-windows.ts` line 48 calls
  `assessWorkWindow(state, field?.trafficable ?? true)`; inside,
  `sprayTrafficable = resolvedOptions.sprayTrafficable ?? true` and the
  positional value only feeds `outdoor`.
- Impact: `manage_work_windows read` can report spray `OK` on a saturated field.
- Fix: pass `{ sprayTrafficable: field?.trafficable ?? true }` (or a single
  trafficability for all three verdicts) at the tool boundary.

### M3. Lightning is a whole-day boolean with no storm model

- Evidence: `workWindowForDay` draws one `bernoulli` per day at
  0.06 x (2 in summer, 0.4 otherwise); `restartDelayHours` is fixed at 2.
- Impact: one strike closes the entire day for every field; there is no link to
  the day's convective cell, precipitation or distance.
- Fix: tie lightning to the day's convective cell intensity/precip (e.g. only
  when `convectiveCellIntensity` is high and precip > 0), and allow a
  per-phase reopen after the restart delay.

## Low

### L1. No multi-day window outlook

- Evidence: the seam caches one upcoming day.
- Fix: keep a bounded 3-7 day read computed from `workWindowForDay` (pure, so it
  costs nothing).

### L2. `enableWorkWindows` defaults to the literal seed `'farmbench'`

- Evidence: `enableWorkWindows(state, seed = 'farmbench')`.
- Fix: require the seed, or fall back to the run's published weather seed.

### L3. Marginal smoke band emits no alert

- Evidence: `workWindowAlerts` alerts at >= `SMOKE_RESTRICT_INDEX` only; the
  marginal band appears only as a reason inside `assessWorkWindow`.
- Fix: add a low-severity alert at the marginal band.

### L4. Scratch/restart delay not fully enforced

- Evidence: `restartDelayHours` is published, but no scheduler code delays re-entry by it.
- Fix: add a resume condition or a pause of two hours after a lightning day.

## Checked and working

- The window is one consolidated verdict shared by spray, harvest and outdoor, with canonical codes and enabling tools.
- The seam is default-enabled in sessions, cached for the upcoming day at Night, and omitted cleanly when absent.
- `workWindowGateForOrder`/`workWindowOperationForOrder` connect orders to the gate, and carry-over resume conditions include smoke/lightning.
- A `wildfire_smoke` event really closes the window.
