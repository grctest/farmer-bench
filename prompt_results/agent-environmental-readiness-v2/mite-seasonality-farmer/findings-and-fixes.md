# Findings and fixes

Severity-ranked defects from the 2026-12-28 re-derivation of
`prompts/environmental-prompts/39-mite-seasonality-farmer.md` against the
current `src/` and `lat.md/` tree. Each finding was reproduced on fixed seed
`1` unless marked source-only.

## F-01 — [High] Harvested honey has no traceability lineage, so it cannot be sold

- **Observed:** `manage_bees action=harvest` creates a `honey_extracted` lot
  with `id`, `productId`, `quantity`, `unit`, `valueCents`, `grade` and no
  `origin`/`seedLot`/`harvestReport`/`processedFromLotId`.
  `sell_product` runs `residueTestRequired('honey_extracted')` (true,
  `food-safety.ts:17-29`, `:47-51`) and `traceabilityComplete(lot)`
  (`food-safety.ts:463-485`), and returns
  `TRACEABILITY_INCOMPLETE` for every honey lot. Probe: 13 lb day-240 lot,
  sale refused; `sample_lot` returns `UNKNOWN_PROGRAMME` and cannot stamp it.
  Existing test `tests/unit/runner/apiary-tools.test.ts:48-55` manually injects
  `origin` to make the sale pass, confirming the gap.
- **Files/symbols:** `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  (lot literal around `:349-365`), `src/farmbench/engine/food-safety.ts#traceabilityComplete`.
- **Fix:** stamp apiary lineage on the lot at harvest, e.g.
  `origin: { herdId: entry.colony.id, day: state.clock.day, yearIndex: state.clock.yearIndex }`
  (or a dedicated `apiaryOrigin`), and accept it in `traceabilityComplete`.
  Route `TRACEABILITY_INCOMPLETE`'s `enablingTool` to a real lineage tool, not
  `sample_lot`. Add a harvest→sell regression test without manual origin.

## F-02 — [High] Non-forced treatment is unreachable after any harvest

- **Observed:** `harvestApiaryHoney` converts kg→lb with
  `Math.floor(harvestableKg * 2.2046)` (`registry-apiary-harvest.ts:149`),
  leaving a fractional honey remainder (probe: 0.424 kg after 3.15 kg).
  `manageBeesTreat` rejects any non-forced treatment while `honeyKg > 0`
  (`registry-livestock-bees-actions.ts:601`), and a next-day harvest returns
  `INSUFFICIENT_INVENTORY` (0 lb). The only mid-season treatment route is
  `force: true`, which condemns the remainder and docks standing by 5.
- **Files/symbols:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`
  (`:601`), `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  (`:149`).
- **Fix:** allow harvest to clear the residual (round rather than floor once
  the remainder is below one pound, or add a `clear_supers` path), and/or gate
  the non-forced treatment check on a real super threshold (e.g.
  `honeyKg >= 0.5` ≈ 1 lb) instead of `honeyKg > 0`. Add a test that harvests
  then treats without `force`.

## F-03 — [Medium] `predictedThresholdDay` is always null

- **Observed:** both apiary readouts hard-code
  `predictedThresholdDay: null`:
  `src/farmbench/engine/observe-views.ts:6855` and
  `src/farmbench/tools/registry/foundation.ts:928`. The client renders the
  field (`src/_astro/src/components/game/apiary-desk.tsx:245`). The agent
  cannot see when the colony will cross the 50% damage gate.
- **Files/symbols:** `projectApiaryBlocks` (`observe-views.ts:6853-6859`),
  `get_apiary_quality` (`foundation.ts:928-934`), type at
  `src/farmbench/engine/observe.ts:2522`.
- **Fix:** compute the day from the same `varroaSeasonFactor(day, tMaxC)` and
  `daily_mite_growth * MITE_SEASONAL_GAIN` used in `bees.ts:1413-1424`, and
  return null only when growth is zero or the load is already above the gate.

## F-04 — [Medium] Forced treatment docks 5 standing even when no honey is condemned

- **Observed:** `manageBeesTreat` sets
  `const standingHit = force ? forcedTreatmentStandingHit() : 0`
  (`registry-livestock-bees-actions.ts:717`) regardless of `condemnedKg`.
  Probe with `honeyKg = 0`: guard reported `condemns: false, standingHit: 0`,
  but the action applied `standingHit: 5` and band `watch`.
- **Files/symbols:** `manageBeesTreat` (`:702-720`), `get_bee_treatment_guard`
  (`src/farmbench/tools/livestock/bees.ts:23-95`).
- **Fix:** make the penalty conditional on the same predicate:
  `const standingHit = force && condemnedKg > 0 ? forcedTreatmentStandingHit() : 0;`
  and only upsert the `forcedTreatmentPenalty` seam when `standingHit > 0`.

## F-05 — [Low] One tick of growth is added on top of the cumulative knockdown

- **Observed:** `varroaGrowthFactor` returns 1 at
  `elapsedDays === treatmentDays` (`apiary-quality.ts:133`), and the same tick
  applies the cumulative knockdown (`bees.ts:1541`), so that day's growth is
  appended to `accumulatedMiteGrowth`. Probe: day-190 treatment ended at
  `0.01664` instead of `0.016`.
- **Files/symbols:** `src/farmbench/engine/bees.ts:1524-1556`,
  `src/farmbench/engine/apiary-quality.ts#varroaTreatmentGrowthFactor`.
- **Fix:** on the tick where `elapsedTicks >= mite_treatment_days * 4`, apply
  the knockdown without adding the tick's growth (clamp the elapsed days fed to
  `varroaGrowthFactor` to `treatmentDays - epsilon`, or check the end first).

## F-06 — [Low] Two apiary readouts disagree on `varroaSeasonFactor`

- **Observed:** day 240 same state: `get_observation` reported `0.632`,
  `get_apiary_quality` reported `0.553`. `projectApiaryBlocks`
  (`observe-views.ts:6788`) and `apiaryAlerts` (`bees.ts:982`) call
  `varroaSeasonFactor(day)` without `tMaxC`; `foundation.ts:944` passes
  `weather?.tMaxC`; the tick (`bees.ts:1417`) passes `wx.tMaxC`.
- **Files/symbols:** `observe-views.ts:6788`, `bees.ts:982`, `foundation.ts:944`.
- **Fix:** thread `weatherView.tMaxC` into `projectApiaryBlocks` and use the
  seeded weather in `apiaryAlerts`; publish one helper so the readout matches
  the tick.

## F-07 — [Low] `miteDynamics.treatmentWindowOpen` uses two thresholds

- **Observed:** `WINTER_RISK_MITE_THRESHOLD` (0.25) in
  `observe-views.ts:6857` vs literal `0.3` in `foundation.ts:929`.
- **Fix:** import and use one published constant (or a shared helper) in both
  projections.

## F-08 — [Low] Mite alert onset is season-insensitive

- **Observed:** `apiaryAlerts` (`bees.ts:982-995`) fires whenever
  `miteLevel > MITE_HEALTH_DEBIT_THRESHOLD / 5` (0.10) in every season; only
  the severity varies with `varroaSeasonFactor`. In winter the curve will not
  grow that load, so the alert is noisy.
- **Fix:** scale the watch threshold with the season factor, or publish the
  projected threshold day (F-03) instead of a fixed 10% trigger.

## F-09 — [Low] Forced-treatment residue hold blast radius is undisclosed

- **Observed:** `apiarySaleBlocked` / `honeyResidueViolationActive`
  (`food-safety.ts:1047`, `:1060`) block **all** farm honey while any colony
  carries the flag. Probe: after force-treating one colony, `sell_product`
  refused a clean lot harvested earlier with `HONEY_RESIDUE_VIOLATION`. The
  guard only reports the single colony.
- **Fix:** publish the farm-wide `honeySaleBlocked` state, the
  `clear_honey_residue` recovery tool and its verified-resample requirement in
  `get_bee_treatment_guard` before a forced treatment.

## Summary table

| ID | Severity | Area | Impact |
|---|---|---|---|
| F-01 | High | Sale | Harvested honey cannot be sold; profit loop dead-ends |
| F-02 | High | Treatment | Non-forced mid-season treatment unreachable; forced path forced |
| F-03 | Medium | Orientation | No projected threshold day |
| F-04 | Medium | Forced treatment | Standing penalty applied when nothing is condemned |
| F-05 | Low | Treatment | One growth tick added on top of cumulative knockdown |
| F-06 | Low | Orientation | Season factor readouts disagree (temp term) |
| F-07 | Low | Orientation | Treatment-window threshold differs between readouts |
| F-08 | Low | Orientation | Alert onset threshold not seasonal |
| F-09 | Low | Sale/forced | Farm-wide residue hold not disclosed before force |

## Implementation status

All nine findings are implemented and verified with targeted tests on the
current tree (2026-12-30).

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` (stamps `origin: { apiaryId, day, yearIndex }`), `src/farmbench/engine/food-safety.ts#traceabilityComplete` (accepts apiary lineage), `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`, `src/farmbench/engine/observe-alerts.ts` (`TRACEABILITY_INCOMPLETE → manage_livestock action:inspect`) | `bun test tests/unit/runner/apiary-tools.test.ts` — "harvests extracted honey in Evening and sells it at catalog price" passes without injecting an origin |
| F-02 | High | Implemented and verified | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` (clears sub-pound residual when a full-supers harvest leaves only rounding dust) | `bun test tests/unit/runner/apiary-tools.test.ts` — "clears a full-supers harvest so a non-forced treatment is reachable" passes |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/bees.ts#predictMiteThresholdDay`, `src/farmbench/engine/observe-views.ts#projectApiaryBlocks`, `src/farmbench/tools/registry/foundation.ts#apiaryQuality` | `bun test tests/unit/engine/apiary-varroa-treatment.test.ts` — "projects a threshold day before the gate and null once past it"; runtime check at day 120 reported `predictedThresholdDay 214` in both readouts |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat` (standing hit and seam tied to `condemnedKg > 0`) | `bun test tests/unit/runner/apiary-tools.test.ts` — "forced treatment on an empty hive does not dock buyer standing" passes |
| F-05 | Low | Implemented and verified | `src/farmbench/engine/bees.ts` tick growth (treatment elapsed clamped inside the final window tick before the cumulative knockdown) | `bun test tests/unit/engine/apiary-varroa-treatment.test.ts` — "the cumulative knockdown tick does not add one more growth tick" yields `0.016` |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts:projectApiaryBlocks` and `src/farmbench/engine/bees.ts#apiaryAlerts` both pass seeded `tMaxC` into `varroaSeasonFactor` | Runtime check at day 120: `get_observation` and `get_apiary_quality` both reported `varroaSeasonFactor 0.418` |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#apiaryQuality` imports `WINTER_RISK_MITE_THRESHOLD` | Source-verified; both readouts agree in the day-120 runtime check |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/bees.ts#apiaryAlerts` scales `miteWatchLevel` with the season (`MITE_WATCH_SEASON_BASE`) | `bun test tests/unit/engine/apiary-varroa-treatment.test.ts` — "mite alert onset scales with the warm-brood season" passes |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard` publishes `farmWideHoneySaleBlocked`, `farmWideResidueHoldOnForce`, `honeyResidueViolation`, `residueRecoveryTool: clear_honey_residue` and the verified-resample requirement | Runtime guard invocation returned those fields with `condemns: true`, `standingHit: 5` |

