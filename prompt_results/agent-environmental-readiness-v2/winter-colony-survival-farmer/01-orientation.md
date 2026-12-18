# Stage 1 - Orientation

Reading colony strength, stores, queen state and mite pressure before winter.

Evidence: **source-verified** unless labelled. No runtime probe was run.

## What works

- `get_apiary_quality` (foundation.ts:777-900) publishes, per colony:
  `healthPct`, `population`, `honeyKg`, `miteLevel`, `queenStatus`,
  `beeFeedTicksRemaining`, `honeyWithdrawalUntilTick` / `honeyWithdrawalActive`,
  `splitReady` / `splitBlockers`, `winterRisk`, `varroaSeasonFactor`,
  `forageIndex`, `waterL` / `waterStressed`, `forageDearthTicks` and a
  `miteDynamics` block.
- `ApiaryObservation` (observe.ts:1661-1728, built in observe-views.ts:4356-4491)
  adds `feedEtaTicks`, `syrupReserveKg`, `winterFeedDeficitKg`,
  `starvationTicks`, `springSurvivors`, `winterLossAppliedYearIndex`, the bloom
  calendar and `miteDynamics`.
- Apiary alerts (bees.ts:842-966) cover dead colonies, low health, water stress,
  mite pressure, smoke taint, siting hazard, queenless, low feed ETA, withdrawal,
  forage dearth and split readiness. `get_bee_treatment_guard`
  (tools/livestock/bees.ts:19-92) reports mite load, honey on the hive,
  withdrawal days remaining and whether a forced treatment condemns supers.
- `manage_bees action=inspect` returns the full persisted entry plus the live
  projection and a condition block (registry-livestock-bees.ts:177-200), so
  every persisted field (including `requeenUntilTick`) is reachable somewhere.

## Gaps for an agent

- The next queen checkpoint is not published anywhere: the days `[30, 120, 240]`
  are local to the tick (bees.ts:1154-1176) - **M2 (prior), Low**.
- `get_apiary_quality` omits `syrupReserveKg`, `winterFeedDeficitKg`,
  `springSurvivors`, `starvationTicks` and the winter ration target even though
  the observation carries most of them - **N4, Medium**.
- `feedEtaTicks` / `beeFeedTicksRemaining` is in days but named and thresholded
  as phase ticks - **N3, Medium**.
- `miteDynamics.predictedThresholdDay` is always null and the two readouts
  disagree on the treatment-window threshold (0.25 vs 0.3) - **L2 (prior),
  Low**.
- Queenless, smoke, siting, withdrawal, dead and low-health alerts lack the
  structured `enablingTool` - **N10, Low**.

## Verdict

**Exposed and functional for most colony state.** An agent can see health,
population, honey, mites, queen status, feed ETA, risk band and split
readiness. The orientation weak spot is winter stores: the reserve/deficit and
ration target are not on the named quality tool, and the ETA's unit is wrong.
