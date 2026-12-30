# 07 — Profit

## Scope

Does a fixed-seed 365-day year make work windows consequential so ignoring them
costs yield or safety, or are they cosmetic?

## Source verification (`source-verified`)

The work window is a gate, not a direct crop-yield debuff:

- `src/farmbench/engine/work-windows.ts` only produces verdicts; no agronomic
  term reads `smokeIndex` for crops.
- Smoke does feed the apiary: `src/farmbench/engine/bees.ts` and
  `src/farmbench/engine/apiary-quality.ts` (`smokeForageFactor`,
  `smokeHoneyTaintRisk`) reduce forage and taint honey. A smoke-aware beekeeper
  loses yield; a pure grain farmer does not lose yield directly from smoke.
- The yield consequence is through **timing**. A closed window refuses a harvest
  booking, so the crop stands. `src/farmbench/engine/timing-curves.ts`
  `standingShatterPct(daysStanding)` and `shatterLossFactor(moisturePct,
  daysDelayed)` price the delay; `standingShatterPct` uses the 20%-moisture
  basis and is 0.4%/day, and `shatterLossFactor` charges `daysDelayed * (0.004 + dryness *
  0.01)`. `src/farmbench/engine/crop-completion-harvest.ts` uses
  `daysDelayed = harvestDelayDays(stand, completedClock)` for the realized
  shatter/yield and moisture dockage.
- Delayed spray also leaves pest pressure unresolved, and `spray_field` is
  refused outright on a closed day.
- `src/farmbench/runner/scripted-day-loop.ts` treats `SMOKE_RESTRICTED` and
  `LIGHTNING_WINDOW` as a retry-next-day (not a script failure), which confirms
  the intended agent loop.

## Runtime probe (`runtime-probed`)

Fixed seed `1`, year 0 window statistics (`workWindowForDay`):

- Harvest season days 230–320: 47/91 closed (~52%), 15 marginal, longest closed
  run 5 days.
- Spray season days 120–230: 57/111 closed (~51%), 16 lightning days.
- Whole year: 182/365 closed (49.9%), 69 marginal, 24 lightning, longest run 5.

Using `standingShatterPct`: an expected 1–2 day wait at harvest (a ~50% closure
rate gives a geometric mean of ~1 day) costs ~0.4–0.8% yield; a 5-day closure
run costs ~2.0%. A lightning day at harvest is a guaranteed refusal with a
2-hour restart delay.

## What works

- Ignoring the window is **not** cosmetic: `harvest_field`/`spray_field` are
  refused, so the crop stays standing and accrues shatter/dry-down loss, and
  the next harvest attempt happens only after the seed's next open day.
- The agent can plan ahead: the observation publishes a 3-day
  `workWindowForecast` and the daily `workWindow` verdict.
- The scripted driver's retry loop tolerates closed windows without crashing.

## What is broken or missing

1. **The uniform smoke draw distorts cost calibration (Medium).** Real wildfire
   smoke is ~12%/year (events catalog) and seasonal; the uniform draw makes
   ~50% of the year closed, so the simulated yield drag is much larger than the
   premise's smoke model. This is a calibration issue, not a missing mechanism.
2. **In-flight orders can harvest/spray through a closure (High).** Because the
   scheduler does not pause active orders (findings F2), an agent can start a
   harvest just before a closure and finish it on a closed day, bypassing the
   entire delay cost. That weakens the economic consequence until fixed.
3. **No safety penalty for ignoring lightning (Medium).** Lightning only blocks
   the booking/resume; there is no priced injury or equipment-strike outcome if
   an active order runs through it. The only consequence is the 2-hour restart
   delay and the refusal.
4. **The full 365-day scripted run was not completed inside the probe budget.**
   `runScriptedFarmYear('1')` was started and interrupted after >20 minutes
   without completing (the environment's full-year loop is too slow for a live
   audit probe), so the NAV delta between a window-respecting and a
   window-ignoring strategy is not numerically measured here. The mechanism and
   magnitude above are verified; a recorded NAV comparison remains open.

## How to fix it

- Enforce the window in the scheduler's active/queued loops (F2) so the yield
  consequence cannot be bypassed by starting work before a closure.
- Calibrate the smoke draw to a seasonal/wildfire-risk probability (F5 in
  findings) so the closure rate reflects the stated smoke premise.
- Add a bounded lightning-safety consequence (operator/equipment strike risk)
  for an order that is forced through a lightning window, so "ignore lightning"
  has a safety cost rather than only a delay.
- Add a fast recorded-fixture probe (prebuilt seed-1 state at harvest) to
  measure the NAV delta without a full 365-day stillborn run.

## Status

- Evidence class: `source-verified` + `runtime-probed` (window stats); NAV
  comparison not completed
- Outcome: **consequential through harvest delay and lost spray windows; the
  active-order loophole and missing lightning penalty blunt the edge**

