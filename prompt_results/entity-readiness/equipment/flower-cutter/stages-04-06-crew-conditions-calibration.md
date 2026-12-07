# Stages 4–6: crew operability, field conditions, settings/calibration

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 4 crew | Stage 5 conditions | Stage 6 calibration |
|---|---|---|---|
| Public tool/action | `start_work_order`; labour tools | work order; observation | calibration tools |
| Registration & availability | crew hired, specialty | trafficability/bloom gates | `CALIBRATION_KINDS` |
| Handler | `operatorQualifiedForOperation` (`scheduler/index.ts:278`) | `weatherWearMultiplier`; `machineGrounded` | `applyCalibrationConsequences` |
| Engine mutation | worker hours/fatigue, wage ledger | wear/rate | calibration state |
| Scheduler/Night | `dailyLaborCycle` | Night wear | `machinery-system.ts` |
| Persisted state | worker hours, fatigue | condition, hours | `calibrationDays` |
| Observation/alert | qualified operations (`observe-views.ts:3113`) | bloom/rain/trafficability | calibration alert |
| Ledger/NAV | `settleWorkerPay` | resale recompute | service cost |
| Exact symbol | `HAND_HARVEST_LABOUR` `scheduler/capacity.ts:166` | `waterFreezeFraction`/weather | `CALIBRATION_KINDS` `calibration.ts` |
| Evidence class | source-verified | source-verified | source-verified |

## Stage 4 — Crew operability, qualification and per-cut labour

- `cut_flowers` has a published hand-harvest requirement: crew 4, 12 h/acre,
  48000¢/acre (`scheduler/capacity.ts:180-186`) with the same figure in
  `labor.ts:20`. A flower cut therefore binds crew, hours and cash rather than
  settling as a free machine pass.
- `operatorQualifiedForOperation` requires the mapped specialty for hired
  hands (`scheduler/index.ts:278-344`), and the mapping is
  `cut_flowers → flower_cutter` (`:258`).
- The wage bill posts through `settleWorkerPay`, and fatigue is persisted.

## Stage 5 — Best and worst field conditions

- Wear, rate factor and grounding use persisted machine condition; weather
  feeds the Night wear multiplier.
- Bloom readiness for repeat-cut flowers is gated in `crop-zones.ts`
  (`flowerStandHarvestReady`, `:711-725`), so a cut outside the bloom window
  is refused rather than silently graded.
- Rain/mud/frost feed the same weather state the herd and machinery systems
  read; the observation surface reports the bloom window and forecast fields.

## Stage 6 — Settings and calibration

`CALIBRATION_KINDS` is a closed catalog; the cutter does not invent a bogus
calibration interval. `applyCalibrationConsequences` changes state for a real
breach, and a bad setting is disclosed before acreage is cut.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 4 Crew | Fully functional | specialty, crew size, per-cut hours and wages are live |
| 5 Conditions | Fully functional | bloom/trafficability/weather gates are state-derived |
| 6 Calibration | Fully functional | closed catalog, no invented interval, consequences applied |
