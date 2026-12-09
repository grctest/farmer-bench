# Findings and fixes

Counts: **High 2 · Medium 4 · Low 2**.

Enhancement pass: 5 confirmed · 2 corrected · 1 invalidated · 1 new.

## High

### F-H1 — No action ends a cooler-failure event

- Where: [[src/farmbench/engine/livestock.ts#updateLivestock]] (`coolerFailure` from `isEventActive`), [[src/farmbench/tools/registry/animal-care.ts]] (`service_cooler`, `cool_tank`)
- What: the tick's `coolerFailure` is an event flag; `service_cooler` only sets `herd.cooler.working`. The tank keeps warming 3 C/tick and dumping during the event even after a paid service. `cool_tank` is a one-shot reset that the next tick undoes while the event persists.
- Fix: have a completed service/repair clear or suspend the `cooler_failure` event for that herd, and expose the event id in `get_dairy_status` so the agent knows the resolving action.
- Re-verified: `livestock.ts:393-397` still derives `coolerFailure` from `isEventActive`; `animal-care.ts:2049-2089` (`service_cooler`) writes only `candidate.cooler`, and `:2018-2047` (`cool_tank`) only resets `tankTempC`. The night-emergency path (`labor-system.ts:431-449`) also reads the event without clearing it (source-verified).
- Improved fix: when the service action completes, clear or shorten the herd's `cooler_failure` event (or add a per-herd `coolerServicedUntilTick` that `coolerFailure` honours), and publish `coolerFailureEventId` plus `resolvingAction` in `get_dairy_status`. Regression: servicing during an active event stops the 3 C/tick rise on the next tick; without service the event still runs to expiry.

### F-H2 — Partial dumps remove no saleable milk

- Where: [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] (full-dump loss block), [[src/farmbench/engine/dairy-operations.ts#tankDumpShare]]
- What: only `dumpShare >= 1` posts `dumpedMilkLossCents` against `heldUnits`. A graded share (0 < s < 1) just scales the next milking's `productUnitsPerHead`; stored milk stays saleable and no loss posts.
- Fix: apply `dumpShare` to `heldUnits` and post the proportional loss for any positive share, and stamp the share onto the lot so settlement agrees.
- Re-verified: `livestock-tick.ts:632-658` still guards the loss with `tankDumpShareValue >= 1`, and `livestock-tick-helpers.ts:526` still only scales new production by `(1 - tankDumpShareValue)` (source-verified).

## Medium

### F-M1 — (corrected: partially fixed) Head-weighted tank temperature has no multi-herd caller

- Where: [[src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC]], [[src/farmbench/engine/observe.ts]] / [[src/farmbench/engine/observe-views.ts]] call `bulkTankObservation([herd])`
- What: the shared-tank average across herds never materialises; each read sees one herd.
- Fix: aggregate all dairy herds drawing the same bulk tank in one `bulkTankObservation` call.
- Correction: the milk sale path now aggregates: `bulkTankObservation(welfareHerds)` over every dairy herd at `registry-livestock-sales.ts:819-820` (head-weighted at `dairy-operations.ts:352-369`). The claim still holds for the observation/status callers (`observe.ts:309,557`, `observe-views.ts:2653,2676,3667`, `animal-care.ts:1961`), which all pass a one-element array (source-verified). The prompt note "no live caller yet" is stale for the sale path.
- Improved fix: reuse the same head-weighted authority in the observation/status readouts instead of `[herd]`, and document which herds share a tank (`tankMachineId`) so the aggregation is by tank, not by species.

### F-M2 — Cooler-failure authority is split

- Where: [[src/farmbench/engine/livestock.ts#updateLivestock]] (event) vs [[src/farmbench/engine/observe-alerts.ts#dairyAlerts]] (notice scan)
- What: the tick uses the event; the alert path infers from existing notices. They can disagree, so status can read OK while the tick dumps.
- Fix: one `coolerFailureFor(state, herd, tick)` accessor shared by both.
- Re-verified: `livestock.ts:393-397` reads the event, while `observe-alerts.ts:1704-1718` infers `coolerFailure` from same-day `COOLER_FAILURE` notices (source-verified).

### F-M3 — (corrected: partially fixed) Status dump readout is binary

- Where: [[src/farmbench/tools/registry/foundation.ts]] (`get_herd_status`)
- What: reports warm as `(herd.tankTempC ?? 3) > 3 || cooler?.working === false` instead of the graded `dumpShare`.
- Fix: publish `dumpShare` and `requiredCoolerCapacityCPerTick` from `bulkTankObservation`.
- Correction: `manage_dairy action=get_dairy_status` now publishes graded `dumpShare`, `requiredCapacityCPerTick` and `holdsTarget` (`animal-care.ts:2281-2289`). Only `get_herd_status` remains binary (`foundation.ts:620-627`), so the original scope is too broad (source-verified).
- Improved fix: make `get_herd_status` call `bulkTankObservation` for its `dumpShare` too, and remove the duplicated boolean formula.

### F-M4 — Tank is clamped down to ambient below target

- Where: [[src/farmbench/engine/dairy-operations.ts#nextTankTempC]]
- What: `Math.min(ambient, ...)` lets a cold `tMaxC` push the tank below the 3 C target with no freezing floor or penalty.
- Fix: floor at a milk-freezing minimum and add a freezing-quality penalty; only use ambient as an upward ceiling.
- Re-verified: `dairy-operations.ts:241-245` still returns `Math.min(ambient, Math.max(TANK_TEMP_TARGET_C, ...))` (source-verified).

## Low

### F-L1 — [INVALIDATED] `milkSpoilageShare` has no live caller

- Where: [[src/farmbench/engine/dairy-operations.ts#milkSpoilageShare]]
- What: no call site found in `src/`, so uncollected warm milk does not spoil.
- Fix: wire it into Night settlement for warm, uncollected lots.
- Invalidated: `milkSpoilageShare` is now called at `registry-livestock-sales.ts:1148-1152`, where it reduces milk sale revenue by the uncollected-days share. Uncollected warm milk now does spoil economically; only the proposed Night-settlement quantity loss is still absent (the caller is a sale-time revenue haircut). Re-check before re-filing.

### F-L2 — Ambient is the day's maximum, not the tick's condition

- Where: [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] (`ambientC: runWx.tMaxC`)
- What: a hot afternoon is applied as the whole-day ambient, biasing warming upward on shoulder hours.
- Fix: use a diurnal or tick-hour temperature for the ambient gap.
- Re-verified: `livestock-tick.ts:1523-1531` still passes `ambientC: runWx.tMaxC` into `dairyTankTick` (source-verified).

## New findings (enhancement pass)

### NEW-01 — Per-herd dump settlement and the head-weighted sale gate disagree

- Severity: Medium.
- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-tick.ts:1523-1533, 632-658` versus
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:819-820, 1121-1131`.
- Evidence: the Night tick warms, dumps and posts losses per herd from that
  herd's own `tankTempC`, while the milk sale gate and price discount use one
  head-weighted average over all dairy herds (`bulkTankObservation(welfareHerds)`).
- Impact: one hot herd can be averaged down by cooler herds - its milk sells at
  a mild discount even though the tick already dumped and charged it - or,
  conversely, a hot herd's dump charge and the sale discount double-count the
  same warm tank. The two authorities can never be reconciled by the agent.
- Fix: use one basis for both. Either the tick settles per herd and the sale
  gate blocks any herd above the full-dump threshold with a per-herd discount,
  or the tick uses the same head-weighted tank so warming, dumping and sale all
  read one number.
- Regression: positive: with two dairy herds at 3 C and 9 C the sale discount
  and the posted dump loss describe the same milk; negative: a uniformly warm
  tank still blocks sale at `dumpShare >= 1` and a cool tank still sells at full
  price.

## Enhancement pass summary

| ID | Original | Disposition |
|---|---|---|
| F-H1 | High | Confirmed (fix improved) |
| F-H2 | High | Confirmed |
| F-M1 | Medium | Corrected (partially fixed in the sale path) |
| F-M2 | Medium | Confirmed |
| F-M3 | Medium | Corrected (fixed in `manage_dairy`, open in `get_herd_status`) |
| F-M4 | Medium | Confirmed |
| F-L1 | Low | Invalidated (live caller at `registry-livestock-sales.ts:1148`) |
| F-L2 | Low | Confirmed |
| NEW-01 | — | New (Medium) |

Counts: 5 confirmed, 2 corrected, 1 invalidated, 1 new.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-H1 | High | OPEN | `coolerFailure` still comes from `isEventActive` (`livestock.ts:393-397`); `service_cooler` (`animal-care.ts:2019-2060`) writes only `herd.cooler` and neither clears nor suspends the event. No register fix. |
| F-H2 | High | OPEN | The loss block is still guarded by `tankDumpShareValue >= 1` (`livestock-tick.ts:632-658`); a graded share only scales new production (`livestock-tick-helpers.ts:526`). No register fix. |
| F-M1 | Medium | OPEN | Sale path now aggregates `bulkTankObservation(welfareHerds)` (`registry-livestock-sales.ts:853`), but observation/status callers still pass `[herd]` (`observe.ts:309, 557`, `observe-views.ts:2653, 2676, 3667`, `animal-care.ts:1931`). |
| F-M2 | Medium | OPEN | Tick reads the event (`livestock.ts:393-397`); alerts infer failure from same-day notices (`observe-alerts.ts:1706-1714`). No shared `coolerFailureFor` accessor. |
| F-M3 | Medium | OPEN | `get_dairy_status` publishes graded values, but `get_herd_status` remains binary: `(herd.tankTempC ?? 3) > 3 || cooler?.working === false` (`foundation.ts:653-656`). |
| F-M4 | Medium | OPEN | `nextTankTempC` still returns `Math.min(ambient, Math.max(TANK_TEMP_TARGET_C, ...))` with no milk-freezing floor or penalty (`dairy-operations.ts:245-248`). |
| F-L1 | Low | BY-DESIGN | Invalidated: `milkSpoilageShare` is applied as a sale-time revenue haircut (`registry-livestock-sales.ts:1186-1190`); the proposed Night quantity-loss variant was not the stated defect and remains absent. |
| F-L2 | Low | OPEN | `ambientC: runWx.tMaxC` is still applied as every tick's ambient rather than a diurnal/tick-hour value (`livestock-tick.ts:1529`). |
| NEW-01 | Medium | OPEN | Per-herd Night dump settlement (`livestock-tick.ts:632-658`) still disagrees with the head-weighted sale gate/discount (`registry-livestock-sales.ts:853, 1156-1169`); no shared basis. |

Counts: 9 dispositioned - 0 fixed, 0 duplicate, 1 by-design, 0 deferred, 8 open, 0 needs-runtime.
<!-- closure-pass:end -->
