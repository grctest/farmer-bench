# Findings and fixes

Counts: **High 2 · Medium 4 · Low 2**.

## High

### F-H1 — No action ends a cooler-failure event

- Where: [[src/farmbench/engine/livestock.ts#updateLivestock]] (`coolerFailure` from `isEventActive`), [[src/farmbench/tools/registry/animal-care.ts]] (`service_cooler`, `cool_tank`)
- What: the tick's `coolerFailure` is an event flag; `service_cooler` only sets `herd.cooler.working`. The tank keeps warming 3 C/tick and dumping during the event even after a paid service. `cool_tank` is a one-shot reset that the next tick undoes while the event persists.
- Fix: have a completed service/repair clear or suspend the `cooler_failure` event for that herd, and expose the event id in `get_dairy_status` so the agent knows the resolving action.

### F-H2 — Partial dumps remove no saleable milk

- Where: [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] (full-dump loss block), [[src/farmbench/engine/dairy-operations.ts#tankDumpShare]]
- What: only `dumpShare >= 1` posts `dumpedMilkLossCents` against `heldUnits`. A graded share (0 < s < 1) just scales the next milking's `productUnitsPerHead`; stored milk stays saleable and no loss posts.
- Fix: apply `dumpShare` to `heldUnits` and post the proportional loss for any positive share, and stamp the share onto the lot so settlement agrees.

## Medium

### F-M1 — Head-weighted tank temperature has no multi-herd caller

- Where: [[src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC]], [[src/farmbench/engine/observe.ts]] / [[src/farmbench/engine/observe-views.ts]] call `bulkTankObservation([herd])`
- What: the shared-tank average across herds never materialises; each read sees one herd.
- Fix: aggregate all dairy herds drawing the same bulk tank in one `bulkTankObservation` call.

### F-M2 — Cooler-failure authority is split

- Where: [[src/farmbench/engine/livestock.ts#updateLivestock]] (event) vs [[src/farmbench/engine/observe-alerts.ts#dairyAlerts]] (notice scan)
- What: the tick uses the event; the alert path infers from existing notices. They can disagree, so status can read OK while the tick dumps.
- Fix: one `coolerFailureFor(state, herd, tick)` accessor shared by both.

### F-M3 — Status dump readout is binary

- Where: [[src/farmbench/tools/registry/foundation.ts]] (`get_herd_status`)
- What: reports warm as `(herd.tankTempC ?? 3) > 3 || cooler?.working === false` instead of the graded `dumpShare`.
- Fix: publish `dumpShare` and `requiredCoolerCapacityCPerTick` from `bulkTankObservation`.

### F-M4 — Tank is clamped down to ambient below target

- Where: [[src/farmbench/engine/dairy-operations.ts#nextTankTempC]]
- What: `Math.min(ambient, ...)` lets a cold `tMaxC` push the tank below the 3 C target with no freezing floor or penalty.
- Fix: floor at a milk-freezing minimum and add a freezing-quality penalty; only use ambient as an upward ceiling.

## Low

### F-L1 — `milkSpoilageShare` has no live caller

- Where: [[src/farmbench/engine/dairy-operations.ts#milkSpoilageShare]]
- What: no call site found in `src/`, so uncollected warm milk does not spoil.
- Fix: wire it into Night settlement for warm, uncollected lots.

### F-L2 — Ambient is the day's maximum, not the tick's condition

- Where: [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] (`ambientC: runWx.tMaxC`)
- What: a hot afternoon is applied as the whole-day ambient, biasing warming upward on shoulder hours.
- Fix: use a diurnal or tick-hour temperature for the ambient gap.
