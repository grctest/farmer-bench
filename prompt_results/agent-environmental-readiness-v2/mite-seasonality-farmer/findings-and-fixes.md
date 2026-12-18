# Findings and fixes - mite seasonality (re-audit)

Re-audit of the post-remediation tree. Evidence is **source-verified** (read in
`src/` or `lat.md` during this audit) or **committed-artifact**
(`docs/reference/`). No **runtime-probed** evidence: under the compute limit no
tests, check chain or 365-day simulation were run. No runtime probe was run.

## Resolved since previous audit

- **H1 (phantom apiary-level hold) - Resolved.** `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`
  (approx. lines 1024-1039) now derives the block from each apiary entry's
  `honeyWithdrawalUntilTick` via `honeyLotHoldUntilTick` + `lotHoldActive`, plus
  the persisted residue flags in `#honeyResidueViolationActive` (1010-1017).
  `HoneyWithdrawalState` (481-488) no longer declares any apiary-level hold
  field. The sale paths (`src/farmbench/tools/registry/markets.ts` 986-1000,
  `market-channels.ts` 964-976, `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`
  36-59) agree with that read.
- **Seasonal mite factor now published (was a stage-1 Medium gap).**
  `src/farmbench/tools/registry/foundation.ts` 874-875 and
  `src/farmbench/engine/observe-views.ts` 4424-4425 publish
  `varroaSeasonFactor`; `ApiaryObservation` declares it in
  `src/farmbench/engine/observe.ts` 1686.
- **Honey-lot hold countdown now published (was a stage-6 Low gap).**
  `src/farmbench/engine/observe-alerts.ts#apiaryStorageAlerts` (2735-2770)
  emits `apiary_hold:<colony>:<tick>` with ticks remaining, and
  `ApiaryObservation.holdCountdown` (`observe.ts` 1720-1727) carries
  `holdUntilTick` / `ticksRemaining`. `get_bee_treatment_guard` also returns
  `withdrawalUntilTick`-derived `lotHoldActive` (`src/farmbench/tools/livestock/bees.ts`
  56-82).
- **Treatment guard read exists and is functional (was a stage-4 gap).**
  `get_bee_treatment_guard` (`src/farmbench/tools/livestock/bees.ts` 19-92)
  reports mite load, supers, condemnation preview, withdrawal days remaining,
  apiary-wide sale block and standing hit.

## Status of every finding in the previous findings-and-fixes.md

| Prior id | Decision | Basis |
|---|---|---|
| H1 phantom apiary hold | **Resolved** | `apiarySaleBlocked` reads per-entry withdrawal + residue flags; no phantom field remains |
| M1 growth added over knockdown | **Partially resolved** | Growth is zeroed while a treatment is inside its 42-day window, but the window is a hardcoded constant and growth is still added to the knockdown at the window edge |
| M2 `predictedThresholdDay` null | **Still present** | `foundation.ts` 878 and `observe-views.ts` 4465 still hardcode `null` |
| L1 season-insensitive alert threshold | **Partially resolved** | Season now escalates severity, but the trigger threshold (`miteWatchLevel`) is unchanged year-round |
| L2 seasonal constants not catalog-backed | **Still present** | Peak/spread/floor/health-floor/`MITE_SEASONAL_GAIN` are still code literals |

## Open findings

Severity-ranked. "Prior" marks a carried finding; the rest are new in this
re-audit.

### Medium

#### M1. Treatment-window suppression is a hardcoded 42 days, not the catalog's `mite_treatment_days`; growth is still added to the knockdown at the window edge

- Prior: M1, partially resolved.
- Evidence: `src/farmbench/engine/bees.ts#updateColony` passes only
  `treatmentElapsedDays` into `varroaGrowthFactor` (approx. 1305-1320), so
  `src/farmbench/engine/apiary-quality.ts#varroaTreatmentGrowthFactor`
  (111-124) falls back to `VARROA_TREATMENT_WINDOW_DAYS` = 42
  (`apiary-quality.ts` 56-58). The catalog value is independently
  `mite_treatment_days: 42` (`src/farmbench/catalog/data/apiary/apiary.json`
  20). The treatment settlement still computes
  `miteLevel = startingMiteLevel * (1 - mite_cumulative_efficacy) + accumulatedMiteGrowth`
  (`bees.ts` 1431-1435), where `accumulatedMiteGrowth` includes the growth of
  the tick on which the window expires. Tests pin the constant, not the catalog
  (`tests/unit/engine/apiary-varroa-treatment.test.ts` 59-89), so a catalog
  change would not be caught.
- Impact: today the two 42s coincide, so realized efficacy stays near the
  published 92%. If `mite_treatment_days` ever moves, growth resumes inside a
  running treatment and is added on top of the knockdown - exactly the prior
  defect.
- Fix: pass `treatmentDays: rules.mite_treatment_days` from
  `updateColony` into `varroaGrowthFactor`; delete or derive
  `VARROA_TREATMENT_WINDOW_DAYS`; settle the knockdown before that tick's
  growth (or force `miteGrowth` to 0 whenever the treatment block will run);
  add a test with a non-42 catalog value asserting the realized drop equals
  `mite_cumulative_efficacy`.

#### M2. `predictedThresholdDay` is still always null

- Prior: M2, still present.
- Evidence: `src/farmbench/tools/registry/foundation.ts` 876-884 returns
  `miteDynamics.predictedThresholdDay: null`; `src/farmbench/engine/observe-views.ts`
  4463-4471 does the same; the field is declared in
  `src/farmbench/engine/observe.ts` 1697-1702. Nothing computes it
  (`grep predictedThresholdDay` finds only the two nulls and the type).
- Impact: the agent sees today's mite load and season factor but not how many
  days remain before the 0.5 damage gate, so treatment timing is guesswork -
  the exact decision this lens exists to test.
- Fix: add one shared `projectMiteThresholdDay({ day, tMaxC, miteLevel, healthPct, dailyMiteGrowth, seasonalGain, treatmentElapsedDays })`
  in `apiary-quality.ts` that iterates day by day with `varroaGrowthFactor`
  and the `MITE_GROWTH_HEALTH_FLOOR` feedback to `MITE_HEALTH_DEBIT_THRESHOLD`,
  returning `null` past a bounded horizon (e.g. 60 days); call it from both
  read sites.

#### M3. Forced treatment docks 5 standing points even when no honey is condemned, and the guard says 0

- New.
- Evidence: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`
  sets `standingHit = force ? forcedTreatmentStandingHit() : 0` (line 714)
  independently of `condemnedKg` (699-704), then writes the reduced
  `buyerStanding` and `forcedTreatmentPenalty` whenever `force` is true
  (751-762). `get_bee_treatment_guard`
  (`src/farmbench/tools/livestock/bees.ts` 83) reports
  `standingHit: condemns ? forcedTreatmentStandingHit() : 0`, and
  `condemns` is false when `honeyKg` is 0 (55, 73). The only forced-treatment
  test uses `honeyKg: 2` (`tests/unit/runner/apiary-tools.test.ts` 220-299).
- Impact: forcing a treatment on an empty hive silently costs 5 standing
  points (band can drop reliable -> watch, which changes the honey price
  multiplier and hive-sale band) after the guard promised no hit.
- Fix: compute `standingHit = condemnedKg > 0 ? forcedTreatmentStandingHit() : 0`
  and reuse one helper in the guard; add a `force: true, honeyKg: 0` test
  asserting no standing change and `standingHit: 0`.

#### M4. The committed mite-seasonality lens evidence is a one-day honey-grade proxy, not season-long treatment evidence

- New.
- Evidence: the `mite-seasonality-farmer` lens is a `lotLens`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts` 983-990) whose
  careful/control patches are `{ valueCents: 100_000, grade: 'A' }` versus
  `{ valueCents: 30_000, grade: 'processing' }` on a synthetic `CF-LOT`
  (`lotTransform`, 372-391; the honey lot is even booked in `bu`).
  `runLensCounterfactual` uses `spec.horizonDays ?? 1`
  (`src/farmbench/runner/scenario-library.ts` 896-935), and this lens sets no
  horizon. The committed entry
  (`docs/reference/scripted-year-baseline.json`, `lensCounterfactuals[33]`)
  records `deltaCents: 70000`, exactly `100000 - 30000`, `pass: true` -
  **committed-artifact**. All three reference-year attempts in the same file
  are unprofitable (seeds 1/2/3, `profitable: false`) - **committed-artifact**.
- Impact: the prompt note's "profitable seasonal-treatment lens resolved"
  rests on an artifact that never runs mite growth, treatment or a season. It
  proves honey grade moves NAV, not that timing treatment to brood months
  pays.
- Fix: either give the lens `horizonDays: 365` and real steps (establish a
  colony, raise mite load, treat inside vs outside the brood season, sell the
  honey) or mark it `proxy: true` with a renamed seam such as
  `honey lot grade (NAV proxy)` and stop citing it as evidence for the
  seasonal mechanic; keep the honest note in the report.

### Low

#### L1. Mite alert trigger is still season-insensitive

- Prior: L1, partially resolved.
- Evidence: `src/farmbench/engine/bees.ts#apiaryAlerts` 881-895 fires when
  `colony.miteLevel > miteWatchLevel` (`MITE_HEALTH_DEBIT_THRESHOLD / 5` =
  0.1) with no seasonal term; `varroaSeason` only escalates severity when
  `>= 0.7` and the level is above `miteWatchLevel * 2`. A 12% load in January
  and July produce the same medium alert.
- Fix: scale the trigger, e.g. `miteLevel > miteWatchLevel * (0.5 + varroaSeason)`,
  and keep the high-severity branch.

#### L2. Seasonal and treatment constants are still code literals, and mite growth is additive

- Prior: L2, still present.
- Evidence: `VARROA_BROOD_PEAK_DAY` (190), `VARROA_BROOD_SPREAD_DAYS` (70),
  `VARROA_WINTER_GROWTH_FLOOR` (0.08), `MITE_GROWTH_HEALTH_FLOOR` (0.15) and
  `VARROA_TREATMENT_WINDOW_DAYS` (42) live in
  `src/farmbench/engine/apiary-quality.ts` 48-58; `MITE_SEASONAL_GAIN = 26`
  lives in `src/farmbench/engine/bees.ts` 78-79. `apiary.json` carries none of
  them. `updateColony` (424-431) adds growth to the mite level, never
  multiplies by it, so Varroa cannot compound exponentially - the 26x gain is
  the only amplification.
- Fix: move the constants into `apiary.json` (or a provenanced
  `CALIBRATED_APIARY` block) with min/max bands and read them in
  `varroaSeasonFactor` and `updateColony`; publish them in the apiary read so
  an agent can see the modeled growth rate.

#### L3. `varroaSeasonFactor` is published with and without the thermal term

- New.
- Evidence: the daily tick uses `wx.tMaxC` (`bees.ts` 1305-1320); 
  `get_apiary_quality` passes `weather?.tMaxC` (`foundation.ts` 874-875);
  the observation (`observe-views.ts` 4424-4425) and the mite alert
  (`bees.ts` 881) call it with the day only. In cool weather the thermal term
  halves the factor (`apiary-quality.ts` 100-103), so the same named field can
  differ by up to 2x between readouts, and both can overstate realized growth.
- Fix: pass the same weather value from one weather read in all four call
  sites, or publish `varroaSeasonFactor` (day only) and
  `varroaSeasonFactorThermal` separately with labels.

#### L4. Mite thresholds are scattered across four values in three modules, and `treatmentWindowOpen` disagrees between readouts

- New.
- Evidence: watch 0.1 (`bees.ts` 882), winter risk 0.25
  (`WINTER_RISK_MITE_THRESHOLD`, `bees.ts` 333-334), treatment-window open 0.3
  (`foundation.ts` 879-882) versus 0.25
  (`observe-views.ts` 4466-4469), damage gate 0.5
  (`bees-mite-constants.ts` 4). `tests/unit/observation-completeness-sales.test.ts`
  290-318 pins the observation to `true` at miteLevel 0.3, so
  `get_apiary_quality` at the same load would say `false`.
- Fix: add one `miteDynamicsView(entry, clock, weather)` in
  `bees-mite-constants.ts` or `apiary-quality.ts` exporting the four named
  thresholds and have both read sites call it.

#### L5. Dead calibrated constants and write-only persisted fields

- New.
- Evidence: `CALIBRATED_APIARY.varroaWithdrawalDays` (56,
  `src/farmbench/engine/calibrated-livestock.ts` 512) and
  `calibratedVarroaEfficacy()` (564-572) have no caller;
  `apiary.supplies` (`apiary.json` 3-6) is only declared in
  `src/farmbench/catalog/schemas.ts` 553; `apiaryWithdrawalActive`
  (`food-safety.ts` 491) is used only by tests; `forcedTreatmentPenalty` and
  `calibratedTreatmentEfficacyPct`
  (`registry-livestock-bees-actions.ts` 61-62, 750, 760, 803-805) are written
  but never read.
- Fix: either consume them (validate catalog efficacy against the calibrated
  band, show efficacy in the guard, read the penalty in standing) or delete
  them so the catalog and state stop carrying write-only claims.

#### L6. Varroa readouts are undersold to the agent

- New.
- Evidence: `get_apiary_quality`'s description (`foundation.ts` 189-194)
  mentions only honey grade, extraction, buyer standing and chain of custody,
  although the result carries mite load, season factor, withdrawal and winter
  risk (806-899). Its `enablingTool` points at split only (897), never at
  treatment. The withdrawal alert (`bees.ts` 933-943) has no `enablingTool` or
  `requires`, unlike the mite alert next to it.
- Fix: describe the Varroa fields, set the enabling tool to
  `manage_bees action=treat` when the mite level is above the damage gate, and
  add `enablingTool: 'get_bee_treatment_guard'` to the withdrawal alert.

#### L7. `treatmentDueDay` can exceed 365 without a year rollover

- New.
- Evidence: `registry-livestock-bees-actions.ts` 820 publishes
  `treatmentDueDay: state.clock.day + treatmentDays` (42), so a day-340
  treatment reports day 382 with no `dueYearIndex`. Other apiary code handles
  the wrap explicitly (`registry-apiary-harvest.ts` 89).
- Fix: publish `treatmentDueTick` plus derived `dueYearIndex`/`dueDay` through
  the calendar helpers, mirroring the harvest next-day logic.

#### L8. The apiary-wide honey hold and the per-lot hold are different facts in the readouts

- New.
- Evidence: a harvested lot is stamped only from the harvested colonies'
  withdrawal clocks (`registry-apiary-harvest.ts` 290-296, 386-388), while
  `apiarySaleBlocked` blocks on **any** colony's withdrawal or residue flag
  (`food-safety.ts` 1024-1039). A colony in withdrawal with `honeyKg = 0`
  therefore leaves lots with no hold that still cannot be sold, and a removed
  colony can leave a lot hold with no apiary block. The sale gate is the
  union of the apiary block and the generic lot gate
  (`markets-tool-sell-spot.ts` 428-447 calling
  `food-safety.ts#lotConsumptionBlock` -> `#lotGradeHoldQuarantineBlock`
  590-604; `market-channels.ts` 896; `community.ts` 1468), so settlement is
  safe; the evidence is not.
- Fix: stamp the lot with the apiary-wide maximum hold at harvest (or carry
  `sourceColonyIds` and scope `apiarySaleBlocked` to the lot's lineage), and
  publish a `holdReason` on the lot/observation so the agent sees why.
