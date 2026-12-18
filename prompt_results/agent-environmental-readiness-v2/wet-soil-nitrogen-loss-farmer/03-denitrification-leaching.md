# Stage 3 - Wet-spring denitrification and leaching

## What works (source-verified)

- `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` (~911-959)
  loses nitrate at a 0.04/day base rate times `exp(0.08 * (T - 15))` and a
  squared anaerobic factor between the onset and full WFPS, capped at the
  nitrate pool. The live call passes `DENITRIFICATION_ONSET_WFPS = 0.5` and
  `DENITRIFICATION_FULL_WFPS = 0.75` (~455-456, ~602-609).
- `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` (~494-517) removes
  `leachable * min(0.15, drainageMm / basis)` with `basis` defaulting to 50 mm,
  and the leachable pool is net of the denitrification just taken, so the same
  kg cannot be lost twice.
- `updateSoilWithFlux` applies both losses through `applyNutrientFlux` and
  asserts the mass balance afterwards (~658). It uses pre-drain WFPS for
  denitrification (~575-579), so infiltration (and any ponding a caller
  supplies) drives the gate before drainage removes water.
- Both rates are scaled by `hoursScale` (~602-616), so a four-tick day books
  the daily curve (see resolved H1 in `findings-and-fixes.md`).
- `soil:wfps:<field>` alerts once WFPS passes the onset
  (`observe-alerts.ts` ~1231-1240) and names `get_drainage_risk`.
- The process ledger records denitrification and leaching per tick and is
  published by `get_nitrogen_balance`.

## Gaps for an agent

- The agent readouts use a different onset than settlement: `anaerobicGateOpen`
  is `wfps > 0.6` and the projected losses call `dailyDenitrificationLossKgHa`
  with no onset arguments (defaults 0.6/1.0) - `observability.ts` ~2673-2677,
  ~2721, `observe-views.ts` ~3660-3664. (F4)
- Only the nitrate fraction is exposed to loss; ammonium from mineralization
  never nitrifies, so a large share of soil N is immune. (F3)
- The leaching readout uses drainage *capacity* (or yesterday's rain), not the
  water actually drained, so it overstates leaching on a dry tiled field.
  (F5)
- There is no forward-looking warning: the alert fires only after the gate is
  already open, and no read combines tomorrow's rain band with WFPS and
  nitrate. (F8)

## Verdict

**Exposed, reachable and functional** - losses are real, reconciled and now
correctly rate-scaled - but the readouts understate the settlement curve and
the lossable pool is narrower than the fertility budget.
