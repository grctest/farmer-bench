# Findings and fixes - combine-settings farmer

All source-verified against current `src/farmbench`. Fixed setup: seed 42,
ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days. Runtime not
re-probed. Counts: Critical 0, High 0, Medium 1, Low 1.

## Medium

### C32-R2 - Combine settings are penalty-only: no setting can beat the no-settings default, and speed has no work-rate cost

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/harvest.ts:355-407`
  (`combineLossFromSettings`: every branch adds rotor loss or cracked grain);
  `src/farmbench/tools/registry-work-order-harvest.ts:56-160` (settings persisted);
  grep over `src/farmbench` shows `groundSpeedKph` has no scheduler hours,
  work-rate or fuel consumer - only loss, schema, verification and effect data.
- **Why:** with no cost for a slow pass, the optimal setting is the minimum
  ground speed with mid-range fan/cylinder/rotor/sieve, or omitting settings
  entirely (zero setting loss). The persona's "tuning edge" cannot beat the
  default, so it is a one-sided avoidance exercise rather than a trade-off.
- **Fix:** tie `groundSpeedKph` to the machine's effective work rate (order
  hours / done acres per tick) so a slow pass costs calendar time and fixed
  costs, and make a correct fan/sieve setting reduce a baseline threshing loss
  so a well-tuned combine can beat the default.
- **Positive regression:** at low speed a harvest order takes more scheduler
  hours but lower loss; at high speed fewer hours but higher loss, and a
  mid-range optimum exists.
- **Negative regression:** out-of-bounds settings still return
  `COMBINE_SETUP_OUT_OF_BOUNDS` with no state change.

## Low

### C32-R1 - Duplicate combine-loss formula in the machinery Night path is shadowed and has a percent/fraction unit mismatch

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery-system.ts:1582-1586` vs
  `src/farmbench/engine/harvest.ts:355-407`; guard
  `machinery-system.ts:1593` (`hasCombineLossApplied`); stamp
  `crop-completion-harvest.ts:1321`; constants `machinery.ts:1787,1803`.
- **Why:** harvest lots are always stamped, so the Night path never runs for
  them; if it did, `COMBINE_ROTOR_LOSS_BASE_PCT / 100` subtracts 0.02
  percentage points instead of 2, so a calibrated combine would keep ~1.98%
  rotor loss. Two divergent formulas are a maintenance trap.
- **Fix:** delete the machinery Night combine-loss block and rely on the
  harvest settlement stamp, or express it as `lossPct - COMBINE_ROTOR_LOSS_BASE_PCT`
  (percent) with a shared helper.
- **Positive regression:** a synthetic unstamped lot with calibrated in-window
  settings receives zero combine loss.
- **Negative regression:** an overdue-calibration lot still receives the 2%
  base loss once in harvest settlement.

## Not findings (checked and refuted)

- V32-01 - settings are admitted by the exported schema and consumed at
  settlement (`field-work.ts:671-687`, `registry-work-order-harvest.ts:56-160`,
  `crop-completion-harvest.ts:834-846`).
- V32-02 - no double count: the harvest stamp makes the machinery copy skip
  (`machinery-system.ts:1593`).
- V32-03 - header mismatch refused by default; priced only with
  `mismatchOverride` (`harvest.ts:483-505`,
  `registry-work-order-harvest.ts:483-505`).
- Rock ingestion downtime is cleared by `completeReadyRepairs`
  (`machinery-system.ts:272,1071`).
