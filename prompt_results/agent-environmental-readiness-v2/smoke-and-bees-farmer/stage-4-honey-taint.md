# Stage 4 — Honey taint (smoke-and-bees farmer)

**Purpose.** Does smoke affect `honeyGrade` or honey lots, or is taint absent from apiary quality?

## What works

`settleApiaryWinterAndStorage` accumulates `smokeTaintPct` when `smokeIndex >= SMOKE_TAINT_ONSET_INDEX (55)`, using `smokeHoneyTaintRisk` (intensity × days × 4), and debits colony health for the excess (`bees-winter-storage.ts:90-106`; `apiary-quality.ts:72-85`). Runtime probe: `smokeHoneyTaintRisk(80,3) = 6.7`. That taint enters `apiaryStorageQuality({..., smokeTaintPct})` (`:123-130`) → `honeyGrade`, which pushes A→B at >8%, A→C at >8% bands and any grade to `processing` at ≥25% (`apiary-quality.ts:141-158`). Probe: `honeyGrade({smoke30}) = processing`, `smoke5 → B`. Taint is persisted (`bees.ts:1330`), published (`ApiaryObservation.smokeTaintPct`), and alerted (`bees.ts:781-789`). `manageBeesCleanStorage` can mitigate 25% (`SMOKE_TAINT_MITIGATION_PCT`, `bees.ts:93`). `source-verified` + `runtime-probed`; `lat.md/livestock.md#Apiary#Winter ration and honey storage`.

## What is broken / missing

No open finding on the mechanic itself. F40-02/F40-03 (stage 1) are perception gaps.

## How to fix

Apply the stage-1 read fixes; no taint-mechanic fix needed.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Taint accumulates and downgrades grade. Works. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `DROUGHT_DEARTH_SEVERITY`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`. Leading caveat: [Medium] `get_apiary_quality` still omits `smokeTaintPct` and honey uses a separate grade label from grain.
