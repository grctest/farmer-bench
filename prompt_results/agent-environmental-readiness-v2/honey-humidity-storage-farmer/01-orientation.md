# 01 — Orientation

## Scope

Can an agent see honey grade, storage conditions, smoke taint and residue holds before committing processing capacity? Surfaces checked: `get_apiary_quality`, `manage_bees action:grade` / `honey_grade`, observation alerts, `get_food_safety_status`.

## What is exposed today

- `get_apiary_quality` (registered at [foundation.ts:200](../../../src/farmbench/tools/registry/foundation.ts), handler [foundation.ts:832](../../../src/farmbench/tools/registry/foundation.ts)) returns per-colony `honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `smokeTaintPct`, `storedGrade`, `storageLossPct`, `storageTempC`, `storageHumidityPct`, `honeyWithdrawalUntilTick`, `honeyWithdrawalActive`, `buyerStanding`, `chainAudit`, `splitReady`/`splitBlockers`, `winterRisk`, `forageIndex`, `waterL`/`waterStressed`, `miteDynamics`, `driftExposureFactor`, and an `enablingTool` hint when split is ready.
- `manage_bees action:grade|honey_grade` ([registry-livestock-bees-actions.ts:1412](../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts)) returns a state-derived grade for every colony and echoes caller grade inputs (`moisturePct`, `floralPurityPct`, `crystallized`, `residueViolation`) as `ignoredArgs`.
- Observation alerts include `apiaryStorageAlerts` ([observe-alerts.ts:3080](../../../src/farmbench/engine/observe-alerts.ts), wired at [observe-alerts.ts:3432](../../../src/farmbench/engine/observe-alerts.ts)), which publishes a `apiary_taint:<colony>:<grade>` alert with loss % and multiplier plus an `apiary_hold:<colony>:<tick>` countdown.
- `buildObservation` ([observe.ts](../../../src/farmbench/engine/observe.ts)) adds `taintReadout` and `holdCountdown` to each apiary row (the countdown reads `miteDynamics.withdrawalUntilTick`, populated from `entry.honeyWithdrawalUntilTick` in [observe-views.ts:6853](../../../src/farmbench/engine/observe-views.ts)).
- `get_food_safety_status` ([w3-read-tools.ts:477](../../../src/farmbench/tools/registry/w3-read-tools.ts)) reports `apiary.withdrawalActive` from `apiarySaleBlocked(state, 'honey_extracted')`.

## What works

- The agent can see the persisted storage climate, loss severity, stored grade, moisture and purity, withdrawal clock and residue-driven buyer standing. `storedGrade` and `storageLossPct` are populated by the Night apiary tick ([bees.ts:1649](../../../src/farmbench/engine/bees.ts)).
- Caller cannot upgrade a grade by passing a label; the grade action ignores those fields.
- `honeyWithdrawalActive` is computed against the live clock, not a stale flag.

## What is broken or missing for an agent

1. **The headline grade is not the sale grade.** `get_apiary_quality` returns `honeyGrade` from `entry.honeyGrade` or `honeyGradeFromHiveState` ([foundation.ts:845](../../../src/farmbench/tools/registry/foundation.ts)), and `manage_bees action:grade` uses only hive state ([registry-livestock-bees-actions.ts:1424](../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts)). Neither applies `apiaryStorageQuality`. Harvest does apply the worse of hive grade and storage grade ([registry-apiary-harvest.ts:207](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts), lines 228-242), so the agent can read `A` while the lot it is about to harvest settles as `B`/`C`/`processing`. In the seed-1 probe, `manage_bees action:grade` returned `A` while `storedGrade` was `B` on an empty hive; after one weather night, `honeyGrade` became `B` because the night settlement defaults purity to 80 when there is no bloom. The read surfaces and harvest therefore use different default purity (`92` in `honeyGradeFromHiveState`/`HONEY_STORAGE_DEFAULTS` vs `80` in `settleApiaryWinterAndStorage`'s `bloomActive ? 88 : 80`).
2. **Storage conditions are only a snapshot.** There is no explicit "effective grade after storage" field, no combined `saleGrade`, and no per-lot view of the storage days that will be used at harvest. The agent must know the harvest-time `min(hiveGrade, storedGrade)` rule from docs.
3. **Alerts point at the wrong enabling tool.** The storage-taint alert says "review with get_food_safety_status", while the action that reports the detailed storage read is `manage_bees action=storage`. The hold alert resolves `get_apiary_status` through the alias map to `get_apiary_quality`, which is correct.
4. **The observation path reads defaults differently.** `apiaryStorageAlerts` uses literal `17.5`/`92`/`55` defaults ([observe-alerts.ts:3085](../../../src/farmbench/engine/observe-alerts.ts)) rather than `HONEY_STORAGE_DEFAULTS`; values agree today but will drift.

## Fixes

- In `apiaryQuality` ([foundation.ts:832](../../../src/farmbench/tools/registry/foundation.ts)) and `manageBeesGrade` ([registry-livestock-bees-actions.ts:1412](../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts)), compute `stored = apiaryStorageQuality(...)` from the persisted entry and publish `effectiveHoneyGrade = worse(hiveGrade, stored.grade)` alongside the raw values.
- Make the persisted default purity single-sourced from `HONEY_STORAGE_DEFAULTS.floralPurityPct` in `settleApiaryWinterAndStorage` ([bees-winter-storage.ts:127](../../../src/farmbench/engine/bees-winter-storage.ts)) so night grading and harvest grading agree.
- Point the `apiary_taint` alert `enablingTool` at `manage_bees action=storage` (or include both tools) and use `HONEY_STORAGE_DEFAULTS` in `apiaryStorageAlerts`.

## Evidence

- `source-verified`: all read surfaces and routes above resolve in current `src/`.
- `runtime-probed` (seed 1, `get_apiary_quality`, `manage_bees grade`, `manage_bees storage`): `grade` returned `A` while `storedGrade` was `A` before the first night and `B` after it; no storage-merged field exists.
- Not verified: the alert rendering in a full model-driven observation turn (no live model provider).

