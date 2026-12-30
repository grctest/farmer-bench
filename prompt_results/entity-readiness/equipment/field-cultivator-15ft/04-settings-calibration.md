# 4. Settings, depth and calibration

## Scope

A cultivation pass must have a validated working depth and pass count; verify
`applyFieldOperationCompletion` consumes those settings so a proper pass
actually prepares a seedbed and flushes weeds while a shallow or invalid pass
does not silently do full work. Check whether `CALIBRATION_KINDS`,
`CALIBRATION_INTERVAL_DAYS` and `applyCalibrationConsequences` provide any
live seam relevant to this implement; if a depth gauge or tyre-calibration
consequence is advertised but unwired, report the gap. An agent must not be
able to label a pass "seedbed ready" while soil and weed state stay unchanged.

## Verdict

**Partially functional** — depth/passes validation, seedbed preparation, weed
flush and the depth-gauge seedbed factor are live. The 3 % depth-gauge fuel
uplift is dead in the normal on-board-tank path (FC-01).

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Depth/pass validation | `start_work_order {depthCm?, passes?}` (aliases `depth_cm`, `workingDepthCm`, `passCount`, `pass_count`) | domain `scheduler`, phase `M/A/E` | `planTillEffect` accepts `0 < depthCm ≤ 20`, integer `passes` 1–3 → `effectData: {kind:'till_soil', depthCm, passes}`; otherwise `VALIDATION_ERROR` with the offending field | `VALIDATION_ERROR` returns the input state, no order appended; a valid order persists `effectData` | response echoes depth/passes; failure data names `field` | none | `src/farmbench/tools/registry-work-orders.ts:424-465`; committed test FC-02 | `source-verified` |
| Seedbed quality | n/a (completion) | invoked when an order completes | `tillPassQuality(depth, passes) = min(1, depth/20 × (0.7 + 0.15 × (passes−1)))`; `seedbedPrepared = depth ≥ 10 && passes ≥ 1`; stamped `seedbedQuality`, `seedbedYearIndex` | field gains `seedbedPrepared`, `seedbedQuality` (0..1), `seedbedYearIndex = completedClock.yearIndex`; `lastTillageYearIndex/Day`; invariant bounds seedbed values | `get_field_status` publishes `seedbedPrepared`, `seedbedCurrentYear`, `seedbedQuality` | none | `src/farmbench/engine/crop-operations.ts:1632-1643`, `:1912-1955` | `source-verified`; committed test FC-02 |
| Weed flush | n/a (completion) | same | `tillWeedMultiplier(depth, passes) = max(0.6, 0.97 − q × 0.07)` (+ up to 0.05 for worn condition); `weedSeedbank *= multiplier` | `weedSeedbank` shrinks; `weedSeedbank` feeds yield (`1 − 0.15 × clamp01(seedbank)`) and the weed-stage view | `get_field_status` publishes `weedSeedbank` and weed stage; an escaped stand grows it back | none | `src/farmbench/engine/crop-operations.ts:1639-1643`, `:1925-1937`, `:2038`; `src/farmbench/engine/yield.ts:387` | `source-verified` |
| Depth-gauge calibration | `calibrate_equipment {machineId, kind:'cultivator_depth', workerId?}` | domain `machinery`, phase `M/A/E`; `calibrationKindsForMachine` maps `kind: 'tillage'` → `['cultivator_depth']`; `CALIBRATION_INTERVAL_DAYS.cultivator_depth = 365`; refuses laid-up machine (`MACHINE_LAID_UP`) and freezing day (`MACHINE_FROZEN`) | stamps `machine.calibrationDays.cultivator_depth = dayOrdinal(clock)`; consumes `CALIBRATION_WORKER_HOURS.cultivator_depth` (1 h) through the labour path | `calibrationDays.cultivator_depth` persists; `CULTIVATOR_DEPTH_SEEDBED_FACTOR = 0.8` multiplies `seedbedQuality` while overdue | Night `applyCalibrationConsequences` emits `CULTIVATOR_DEPTH_UNCALIBRATED` naming `calibrate_equipment`; status projects due/overdue kinds | worker-hours accrue pay/fatigue (or owner hours); no separate cash line | `src/farmbench/engine/calibration.ts:37-95`, `:363-367`; `src/farmbench/tools/registry/machinery-logistics.ts:75-113`, `:119-330`; `src/farmbench/engine/machinery-system.ts:1429-1440`; `src/farmbench/engine/crop-operations.ts:129`, `:1919-1925` | `source-verified`; committed test FC-02 |
| Depth-gauge fuel uplift | n/a (engine) | fired for `operation === 'till'` | `CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT = 0.03` is returned by `cultivatorDepthFuelUpliftPct` and folded by `calibrationFuelUpliftPct`; `workOrderFuelBurnL` passes the bound implement so a tankless path sees it; the tractor on-board tank draw calls `regimeFuelUplift` **without** the implement (FC-01) | not persisted | `CULTIVATOR_DEPTH_UNCALIBRATED` notice says the gauge "adds draft/fuel burn" | the 3 % uplift is not posted on the on-board tank path | `src/farmbench/engine/calibration.ts:363-400`; `src/farmbench/engine/machinery-system.ts:389-401`, `:985-995`, `:1049-1095` | `source-verified` (defect) |
| No silent label | n/a | — | `seedbedPrepared` is derived in the completion branch from the persisted `till_soil` effectData (never from a caller label), and the same write updates soil, residue, compaction and weed state; a `till` order created without depth/passes carries no `till_soil` effect and therefore stamps no seedbed | a forged completion cannot claim a seedbed without the field write | status readout shows the actual persisted state | n/a | `src/farmbench/engine/crop-operations.ts:1884-1960`, `:2080-2120` | `source-verified` |

## Trace

1. `start_work_order` validates depth and passes. `depthCm: 15, passes: 1`
   yields quality `0.525`; `depthCm: 5, passes: 1` yields `0.175`. Out-of-band
   values (`depthCm: 0`, `depthCm: 25`, `passes: 0`, `passes: 4`) fail with
   `VALIDATION_ERROR` and no order.
2. At completion, `applyFieldOperationCompletion` reads the persisted
   `effectData`, computes `seedbedQuality`, and stamps `seedbedPrepared` only
   when `depthCm >= 10 && passes >= 1`. The same branch updates
   `weedSeedbank` by `tillWeedMultiplier`, residue by the retention policy,
   compaction by `compactionAfterPass`, rooting depth, lime incorporation and
   `lastTillageYearIndex`.
3. **Calibration**: the opening cultivator has no
   `calibrationDays.cultivator_depth` stamp, so `calibrationOverdue` returns
   true → `seedbedQuality` is multiplied by 0.8 and the Night pass emits
   `CULTIVATOR_DEPTH_UNCALIBRATED`. Running
   `calibrate_equipment {kind: 'cultivator_depth'}` recovers full quality for
   365 days. The advertised 3 % fuel uplift is computed only in the tankless
   burn path (`workOrderFuelBurnL`); the tractor's on-board tank draw omits the
   implement argument (FC-01).
4. A till order created with neither `depthCm` nor `passes` runs the till
   branch with the 10 cm / 1 pass defaults for compaction and weed math but
   stamps **no** `seedbedPrepared`. This is safe (no false seedbed) but means
   an agent must pass the settings to get the planting bonus.

## Gaps

- **FC-01 (Medium).** Depth-gauge fuel uplift is not charged through the
  on-board tank path (`regimeFuelUplift` omits `implement` in the machinery
  tick).
- **Note (not a defect).** A `till` order with no `depthCm`/`passes` produces
  no seedbed stamp; the symptom is safe but should be documented in the tool
  description (`start_work_order` currently says only "Tillage working
  depth").

## Evidence classes

- `source-verified`: validation, quality/weed math, calibration wiring, seedbed
  derivation.
- `committed-artifact`: FC-02 tests in
  `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`.
- `runtime-probed`: none.

