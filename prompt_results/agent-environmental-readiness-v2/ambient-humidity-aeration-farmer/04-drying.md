# Stage 4 — Drying

Question: does the agent burn fuel to hit target moisture?

## What works

- **source-verified** `estimateDrying` conserves dry matter
  (`output = qty × (100 − moisture)/(100 − target)`) and `dryerBatchFuelGallons` sizes fuel from the batch and moisture removed; `planDryerBatch` caps a window at 500 bu/h × 10 h = 5,000 bu.
- **source-verified** `dry_batch` and the Night dryer controller record batches on `dryingBatches`, post fuel and the commercial fee behind `dryerBatchOnceKey`, and `dryGrainLot` resets the loss share, moves the moisture copy, restarts the aging clock and drops stale aeration equilibrium.
- **source-verified** aeration itself posts a fan-cost `utilities`/`cash` entry per call (`fanCostCents = hours × AERATION_FAN_COST_CENTS_PER_HOUR`), so moving moisture via ambient air is not free.

## Gaps

- The dryer fuel cost is from a calibrated band, but the dryer's air temperature is a persisted setting with no writer, so the batch always runs at the safe ceiling.
- Aeration and drying are independent paths: aeration can rewet while the dryer dries; no optimizer or guard coordinates them.
- Partial capacity passes haircut heat damage only on accepted bushels (good) but the overflow value is untouched, so there is no penalty for repeatedly overflowing.

## Fix

- Add a dryer setpoint action (`manage_storage action=set_drying_temp`) gated by `maxDryingAirTempCForCrop`, and refuse aeration when it would raise lot moisture.
