# Stage 1 — Orientation (honey-humidity-storage farmer)

**Purpose.** Can the agent see honey grade, storage conditions and residue holds?

## What works

`ApiaryObservation` (`observe.ts:1005-1046`) publishes `storedGrade`, `storageLossPct`, `storageTempC`, `storageHumidityPct`, `withdrawalActive`, `buyerStanding` and `miteDynamics`; `projectApiaryBlocks` fills them from persisted state (`observe-views.ts:2041-2052,2026-2028`). `get_apiary_quality` returns `honeyGrade`, moisture/purity, `honeyWithdrawalUntilTick` and `honeyWithdrawalActive` (`foundation.ts:614-651`). The `get_bee_treatment_guard` tool reports `inWithdrawal`, `withdrawalDaysRemaining`, `honeySaleBlocked`, `lotHoldActive` and `standingHit` (`tools/livestock/bees.ts:64-88`). Alerts report smoke taint, withdrawal and residue (`bees.ts:781-828`). `source-verified`; `lat.md/livestock.md#Apiary#Winter ration and honey storage` and `lat.md/enterprise-economics.md#Apiary quality`.

## What is broken / missing

**OPEN F35-04 (LOW) — `get_apiary_quality` omits storage state.** The quality row (`foundation.ts:634-662`) has no `storedGrade`, `storageLossPct`, `storageTempC` or `storageHumidityPct`, though `ApiaryObservation` carries all four. An agent using the primary quality tool cannot read the storage conditions it is meant to manage. `source-verified`.

**OPEN F35-03 (MEDIUM) — stale honey-grade fields in food-safety observation.** `observe.ts:558-572` reads `view.moisturePct`/`view.floralPurityPct` through an unsafe cast, falling back to 18%/90%; the persisted `ApiaryState` fields are `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`). Note: `view.smokeTaintPct` **is** a real `ApiaryState` field (`bees.ts:214`), so that third read is correct — the prior "two of three reads fall back" characterization is refined to two (moisture and purity). `source-verified`.

## How to fix

- Add the four storage fields to `apiaryQuality` in `foundation.ts:634-662` from `entry.storedGrade`/`storageLossPct`/`storageTempC`/`storageHumidityPct`.
- In `observe.ts:558-572`, read `honeyMoisturePct`/`honeyFloralPurityPct` directly; keep `smokeTaintPct` as is.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Grade/storage conditions in observation; quality tool omits storage state. Governing symbols re-verified in `src/`: `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`. Leading caveat: [Medium] the food-safety read still uses stale moisture/purity field names and storage broadcasts one climate to all colonies.
