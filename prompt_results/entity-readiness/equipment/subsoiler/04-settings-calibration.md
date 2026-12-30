# Stage 4 — Settings, depth and calibration

**Stage verdict: Partially functional** — the engine-side deep-till seam is
live and bounded, but the deep settings are not admitted by the closed
`start_work_order` schema (SUB-01); deep relief also ignores implement
condition (SUB-02) and the cultivator-depth calibration fuel uplift does not
reach the tractor tank draw (SUB-03).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Public deep args | `tools/registry/scheduler.ts#start_work_order` (`schemaWithExtraArgs`) + `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | **absent**: no `deepDepthCm`/`deepDepthMm`/`deepDepthIn`/`shankSpacingCm`/`spacingCm` (or snake_case) in the closed schema; `validateToolArgs` returns "must NOT have additional properties" | runtime-probed (validation boundary) |
| Shallow seam | `tools/registry-work-orders.ts#planTillEffect` | `depthCm` 0.1–20 only; stores `{kind:'till_soil', depthCm, passes}`; API-only | source-verified |
| Deep seam | `tools/registry-work-orders.ts#planDeepTillEffect` | accepts `deepDepthCm` (or mm/in aliases) + shank spacing; rejects outside `MACHINE_PHYSICS_BOUNDS` (5–60 cm, 15–120 cm) with `INVALID_TILL_SETTINGS`; stores `{kind:'deep_till', workingDepthCm, shankSpacingCm}` | source-verified (unreachable via public tool) |
| Soil consumer | `engine/crop-operations.ts#applyFieldOperationCompletion` | `deepReach = clamp((workingDepthCm − 25)/20)`; `spacingFactor = clamp(30/spacing, 0.5, 1.5)`; `deepRelief = deepReach × spacingFactor`; `deepCompaction = clamp((field.deepCompaction ?? field.compaction ?? 0) × (1 − 0.55 × deepRelief) + uplift × 0.15)`; `rootingDepthCm = max(existing, 60 + 60 × deepRelief)` | source-verified |
| Condition sensitivity | `engine/crop-operations.ts#machinePhysicsForOrder` + till branch | `conditionFactor = machineWorkRateFactor(attachment.condition)` multiplies surface `compactionRetention`, but **not** `deepRelief` | source-verified |
| Shallow/no-label rule | `applyFieldOperationCompletion` | `deepTill === undefined` ⇒ `deepReach = 0` ⇒ no downward change to `deepCompaction`; a shallow `till_soil` cannot claim deep relief | source-verified |
| Calibration kinds | `engine/calibration.ts#CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` | includes `cultivator_depth` (365 d) and `tyres` (365 d) in addition to planter 365 / sprayer 180 / combine 365 | source-verified |
| Calibration consequence | `engine/machinery-system.ts#applyCalibrationConsequences` + `CULTIVATOR_DEPTH_SEEDBED_FACTOR` (0.8) | overdue `cultivator_depth` multiplies `seedbedQuality` by 0.8 and posts `CULTIVATOR_DEPTH_UNCALIBRATED`; `calibrationFuelUpliftPct` adds 3 % draft uplift | source-verified |
| Fuel uplift wiring | `engine/machinery-system.ts` `regimeFuelUplift` at line 396 | called **without** the implement on the tick tank draw, so a stamp stored on the subsoiler is ignored (SUB-03) | source-verified |
| Calibration tool | `tools/registry/machinery-logistics.ts#calibrate_equipment` | `calibrationKindsForMachine` maps `tillage` → `cultivator_depth`; refuses a laid-up machine or freezing day; charges worker hours | source-verified |

## End-to-end trace

1. **Exposed (broken)** — the `start_work_order` provider schema exposes
   `depthCm` (≤20) and `passes`; the deep-till aliases are not exposed.
2. **Reachable** — an agent *cannot* reach `planDeepTillEffect`; a direct
   engine call (as the acceptance tests do) can.
3. **Executed** — when reached directly, the handler validates bounds and
   stores `deep_till`; the scheduler completes the order and calls
   `applyFieldOperationCompletion`.
4. **Effective** — a 45 cm / 30 cm pass at condition 100 reduces
   `deepCompaction` by 55 % of the current value (plus any wet uplift) and
   raises `rootingDepthCm` to 120 cm; a 30 cm pass gives only 25 % reach; a
   shallow `till_soil` gives none. A condition-50 unit reduces the deep value
   identically (SUB-02).
5. **Observable** — `field.deepCompaction` and `field.rootingDepthCm` are in
   the observation and `get_soil_report`; `CULTIVATOR_DEPTH_UNCALIBRATED`
   names `calibrate_equipment`.
6. **Settled** — the field write persists; `soilGradingQualityFactor` and
   `deepCompactionCarryover` consume it; no ledger line is posted by the
   completion itself.
7. **Repeatable** — the calibration stamp expires after 365 days and re-triggers
   the penalty; the deep index carries 90 % per crop year.
