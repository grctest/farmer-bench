# Stage 6 — Harvest and grade (bloom-calendar farmer)

**Purpose.** Does bloom-driven flow change extractable honey, grade and settlement?

## What works

`harvestApiaryHoney` (`tools/livestock/registry-apiary-harvest.ts:62-403`) checks evening phase, withdrawal holds (`honeyTradeBlocked`, `:36-59`), and extraction/storage capacity via `harvestCapacity` (`apiary-quality.ts:817-849`; `registry-apiary-harvest.ts:125-176`). It grades stored honey through `storageQualityForEntry` using persisted `storageTempC/storageHumidityPct/storageDays` (`:216-237`) and settles quantity/grade to inventory and cash. `honeyGrade` (`apiary-quality.ts:123-175`) applies moisture/purity/crystallization/residue/smoke rules with price multipliers 1/0.9/0.72/0.4; `buyerChannelGate` (`:867-897`) caps and bands the sale.

Crucially for this lens, **bloom now reaches grade indirectly**: `settleApiaryWinterAndStorage` derives `honeyFloralPurityPct = blooming ? 92 : bloomActive ? 88 : 80` (`bees-winter-storage.ts:121-122`) from the same `blooming`/`bloomActive` flags that drive nectar; that purity enters `apiaryStorageQuality` (`:123-130`) and the persisted grade (`bees.ts:1337-1341`). So a bloom-aligned hive earns a better purity/grade basis than a dearth hive. `source-verified`; `lat.md/enterprise-economics.md#Apiary quality`.

## What is broken / missing

No open finding specific to harvest/grade. The stale "grade independent of bloom" claim is resolved (see README). Note that `get_apiary_quality` (`foundation.ts:609-663`) exposes `honeyMoisturePct`/`honeyFloralPurityPct` but not `storedGrade`/`storageLossPct` — an observability gap shared with prompts 35/40 and logged there, not a settlement defect.

## How to fix

No harvest/grade fix required for this lens.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Bloom now reaches purity/grade via storage settlement. Works. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`, `stageForStandGdd`. Leading caveat: [Medium] mowing a blooming cash crop cannot stamp the nectar blackout and the calendar uses flat 30-day months.
