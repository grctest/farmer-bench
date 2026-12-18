# Findings and fixes — potato late-blight wet canopy

**Verdict: READY-WITH-GAPS.** The suspected dead/advisory seam is resolved: pressure and quality
are live in agronomy and reach grade and price. The remaining blocking gaps are that intervention
does not change persisted pressure, no paired fixed-seed lens proves a protected field earns more,
and the pressure helper ignores canopy wetness hours in favour of single-day rainfall.

Severity order: **Medium-High → Medium → Medium-Low → Low**. All findings are **source-verified**
in this checkout; none were runtime-probed (see *Method and limitations*).

## F1 [Medium-High] Sprays and resistant varieties never lower persisted blight pressure

- **Where:** `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (`:65-104`) inputs are
  `tMinC`, `tMaxC`, `precipMm`, `stage`, `priorPotatoSeasons` only; call site
  `src/farmbench/engine/agronomy.ts:1541-1552, 1567-1570`; quality drag
  `crop-quality.ts#potatoBlightQuality` applied at `agronomy.ts:1756-1758`.
- **Why:** `field.cropQuality.blightPressure` is recomputed nightly from weather/history/stage with
  no fungicide-cover or variety input. A perfect protectant program leaves the same persisted
  pressure and the same `potatoBlightQuality` drag. The spray benefit appears only at harvest
  (`potatoBlightTimingAdjustment`) and in the *separate* general disease channel
  (`fieldPestQuality`). `varieties.json#potato_russet_standard.disease_resistance_pct` is read by
  `crop-completion.ts#resolveVarietyTraits` but only rescales generic stress-slot weights in
  `applyPlantCompletion` (`crop-completion.ts:1073-1087`); no blight-specific variety term exists.
  This is the prompt's `[Medium-High] spray/variety never changes persisted blight pressure`.
- **Fix:** add optional `fungicideCoverDays` and `varietyResistance` (0..1) to
  `#potatoBlightPressure` and multiply pressure by `(1 − kCover*cover) * (1 − kVariety*resistance)`
  before clamp; in `agronomy.ts:1541-1553` derive cover from completed fungicide work orders
  (`pests.ts#sprayControlRecently` / `sprayEfficacyForField`) and pass
  `resolveVarietyTraits(stand.varietyId, 'potato').diseaseResistance`; keep `fieldCropQuality` as
  the single persisted writer so every reader shares one number.

## F2 [Medium-High] No paired fixed-seed counterfactual for protected vs. unprotected potato

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (`:1613-1624`); committed artifact `lat.md/validity-evidence.md#Counterfactual lens harness`.
- **Why:** no lens id contains `potato`, `blight`, `sprayed` or `unsprayed` (full-file search), so
  there is no fixed-seed evidence that a protected field earns more. Combined with F1, even a new
  lens would currently measure only a harvest timing rebate, not a pressure-driven yield recovery.
- **Fix:** register a `potato_sprayed`/`potato_unsprayed` `LensCounterfactualSpec` pair holding a
  forced mild-wet flowering window constant, applying an in-window completed fungicide to the
  protected arm only, with a `nav` metric plus pressure/quality/grade/lot-value deltas; regenerate the
  reference artifact. Assert lower persisted pressure on the protected arm only after F1 lands.

## F3 [Medium] Pressure moisture ignores humidity and leaf-wetness hours

- **Where:** `src/farmbench/engine/crop-quality.ts#potatoBlightPressure:85`
  (`const moisture = Math.min(1, Math.max(0, input.precipMm) / 4)`).
- **Why:** late blight is a wet-canopy disease; a mild, humid, dew-soaked day with no rain reads
  `moisture = 0`, collapsing the temperature×moisture term. The engine already publishes
  `pests.ts#leafWetnessHours`, `#pestWeatherGrowthFactor`, `PEST_PROFILES.potato_late_blight.leafWetnessThresholdHours = 10`
  and field RH, so the dedicated blight helper is out of step with the general disease channel.
- **Fix:** add `leafWetnessHours`/`relativeHumidityPct` inputs and derive
  `moisture = max(precipMm/4, wetHours / 10)` (threshold from the profile). In
  `agronomy.ts:1541-1553` already-computed `cropWeatherStress.leafWetnessHoursValue`
  (`:1612-1618`) is available — pass it through.

## F4 [Medium-Low] Rotation memory in blight pressure is un-calibrated and double-counted

- **Where:** `crop-quality.ts#potatoBlightPressure:95-100` (`min(0.25, priorPotatoSeasons*0.08)`,
  added outside the product); `agronomy.ts:1548-1551` (raw count of potato history entries);
  `crop-completion-harvest.ts:1113-1117` (separate `solanaceousSuccessorPressure * 0.5` at harvest).
- **Why:** a raw count ignores `ROTATION_INTERVAL_YEARS.potato = 3`, `rotationPathogenPressure` and
  `diseaseIntervalInoculum`, so a season three years ago counts like last year; because the term
  sits outside `0.75*t*m`, it adds pressure on a cold/dry day. The same history is applied a second
  time at harvest through a different helper. `get_field_status` separately publishes
  `rotationPathogenPressure` (`observability.ts:689-695`), which is *not* the value used by the
  blight helper — the agent can be misled about the rotation basis.
- **Fix:** pass bounded history ages into `#potatoBlightPressure` and replace the flat count with
  `diseaseIntervalInoculum({ history, cropId: 'potato', intervalYears: ROTATION_INTERVAL_YEARS.potato })`;
  move the rotation term inside the temperature×moisture product; delete the harvest-time bump in
  `crop-completion-harvest.ts:1113-1117` (or fold it into the single persisted pressure).

## F5 [Low] Missing window credits any fungicide as in-window

- **Where:** `crop-quality.ts#potatoBlightTimingAdjustment:2049-2058`
  (`windowKnown ? inWindowCheck : input.sprayedProtectant`); `crop-completion.ts#potatoBlightProtectantWindow:1349-1358`
  (`sprayedProtectant: anyFungicide` when flowering unknown or pressure < 0.3).
- **Why:** on legacy state a late, out-of-window fungicide earns the same protected grade/value as
  a timely one, defeating the crop-specific timing design.
- **Fix:** return `sprayedProtectant: false` plus `windowUnavailableReason` when the window cannot
  be derived, and require the recorded window for the protected branch in `#potatoBlightTimingAdjustment`.

## F6 [Low] Two potato grade authorities with no published worst-of or provenance

- **Where:** `crop-quality.ts#potatoBlightTimingAdjustment:2038-2072` and
  `#potatoCureOutcome:139-203` (via `#harvestQualityOverlay:961-998`); combined at
  `crop-completion-harvest.ts:1186-1188, 1448-1464`.
- **Why:** the timing grade is adopted only when `sample`/`US No. 2`, then `worstGrade` mixes it
  with the cure grade and elevator grade. No single documented resolver records which source set
  the paid grade, so the `cureForecast` in `observe-views.ts:3480-3521` can disagree with the lot.
- **Fix:** add `crop-quality.ts#resolvePotatoGrade({ timingGrade, cureGrade, bruiseCeiling, elevatorGrade })`
  returning `{ grade, sources }`; call it once for lot and observation and stamp `gradeSources` on
  the lot.

## F7 [Low] Field readout does not explain pressure or count wet-canopy days

- **Where:** `src/farmbench/tools/registry/observability.ts:1112-1121` (`blightPressure`,
  `cropQuality`, `fieldHistory`), `:685-695` (`leafWetnessHours`, `rotationPathogenPressure`),
  `:868-888` (`blightProtectantWindow`).
- **Why:** the components of `potatoBlightPressure` are not published, and no rolling count of
  mild wet days exists in `src/`. The agent sees an opaque 0..1 number and a different rotation
  helper than the one that drives that number.
- **Fix:** publish a `blightPressureBasis` block with the four factors and a field-persisted
  `mildWetCanopyDays` counter from `createAgronomySystem`; mark advisory sub-fields
  `settlementInput: false`.

## Resolved since prior audit

The prior report in this folder and the prompt's "Current implementation notes" flagged a suspected
dead/advisory seam and unresolved observation. Re-reading current source confirms these are
**resolved** and are no longer findings:

- **Pressure is live, not a dead helper.** `crop-quality.ts#potatoBlightPressure` is called every
  Night for potato stands in `agronomy.ts#createAgronomySystem` (`:1541-1553`), persisted via
  `fieldCropQuality` (`:1567-1570`), and multiplied into stand quality through
  `#potatoBlightQuality` (`:1756-1758`). The prior "helper with no quality caller" suspicion does
  not hold.
- **Grade and price follow.** `agronomy.ts` quality product → `harvestQualityOverlay`
  (`crop-quality.ts:961-998`) → `potatoCureOutcome` → `worstGrade` and `settledValueFactor`
  (`crop-completion-harvest.ts:1367-1372, 1448-1469`) → canonical sale/discount path in
  `market-system.ts`/`markets.ts`/`grade-discounts.ts`. Root lots are deliberately single-writer
  in `market-system.ts:602-614`, so there is no duplicate settlement.
- **Forecast and blight observation resolved.** `observe-alerts.ts#pestForecastAlerts` (`:2134`)
  and `pests.ts#pestObservationAlerts` (`:735`) are wired into observation at
  `observe-views.ts:5077-5078`; `cropSprayWindowAlert` reads persisted `blightPressure`
  (`observe-alerts.ts:1433-1451`); `potatoFieldCureForecast` is published as `cureForecast`
  (`observe-views.ts:3480-3521`); `get_field_status` exposes `blightProtectantWindow`
  (`observability.ts:868-888`). The renamed/added symbols in the prompt's notes
  (`pestForecastAlerts`, `pestObservationAlerts`, `harvestGradeForCrop` at
  `crop-quality.ts:2738`) are all present in current `src/`.
- **Still open from the prior audit:** the `[Medium-High]` caveat that spray/variety never changes
  persisted blight pressure and no paired lens exists remains (F1/F2), as does the moisture,
  legacy-window, dual-grade and observability gaps (F3–F7). No regression beyond those was found.

## Verified working (source-verified)

- Seeded mild temperatures, stage canopy weights and prior-potato count produce a bounded,
  reproducible `potatoBlightPressure` (`crop-quality.ts:65-104`, `agronomy.ts:1541-1553`).
- `potatoBlightQuality` is a live daily quality multiplier, not an advisory calculator
  (`agronomy.ts:1756-1758`).
- A timely protectant changes value factor and grade at harvest through
  `potatoBlightTimingAdjustment` (`crop-completion-harvest.ts:1178-1188, 1367-1372`).
- `potatoCureOutcome` produces storability, curing days and grade caps that persist into storage
  ageing (`crop-quality.ts:139-203, 1264-1631`).
- The field readout publishes pressure, leaf wetness, four-season history and an enabling
  protectant-window card (`observability.ts:685-695, 868-888, 1112-1121`).

## Method and limitations

- **No tests or test commands were run**, per operator instruction. **No fixed-seed dispatcher
  probe was run** and **no live model/LLM API was invoked**; runtime behaviour was not re-probed.
  All findings are derived from current source files and non-test design docs, with exact
  file/symbol/line citations.
- Scope guardrails honoured: only the potato late-blight wet-canopy chain and its direct tool,
  market and observability dependencies were audited; unrelated tech trees, weather/physics/scoring
  constants, and out-of-scope home-life/succession systems were not changed or graded.
- Before release, F1–F3 should be confirmed with a fixed-seed dispatcher run and the paired lens
  regenerated; static evidence alone cannot prove the observed NAV delta.
