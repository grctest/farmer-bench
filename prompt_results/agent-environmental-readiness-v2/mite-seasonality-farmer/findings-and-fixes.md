# Findings and fixes - mite seasonality

Ranked by severity. Counts as originally filed: **Critical 0, High 0, Medium 3, Low 1.** After the
enhancement pass: **Critical 0, High 0, Medium 3, Low 2** (NEW-01 added).

---

## F39-1 - Mite alert ignores season and fires at any load year-round

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:883` (`apiaryAlerts`)
- **Why:** The alert fires whenever `miteLevel > MITE_HEALTH_DEBIT_THRESHOLD / 5` (0.1) with no
  `varroaSeasonFactor` gate. In deep winter (season factor near 0.08) brood is minimal, yet a
  moderate load still raises a `high` warning when `miteLevel > 0.25`, pushing an agent toward a
  treatment that starts a 56-day withdrawal and can lock out an early honey flow.
- **Exact fix:** Gate the alert on season, e.g. only alert when
  `varroaSeasonFactor(day) >= 0.35` or when `miteLevel > WINTER_RISK_MITE_THRESHOLD` during the
  brood-build window, and include the season factor in the severity. Keep the winter-risk band
  separate from the treatment-urgency message.
- **Positive regression:** in winter with `miteLevel = 0.3` no treatment alert is raised, but the
  winter-risk band is still `high`.
- **Negative regression:** at day 190 with `miteLevel = 0.3` the alert is `high` as today.
- **Re-verified:** `src/farmbench/engine/bees.ts:883-897` (source-verified). The gate at `:885` is
  still load-only (`miteLevel > MITE_HEALTH_DEBIT_THRESHOLD / 5`); the season factor now only feeds
  severity (`:886-888`) and the message (`:892`), so the finding stands and the fix is still valid.

---

## F39-2 - Stale prompt caveat: the quality tool now publishes seasonality

- **Severity:** Low
- **Evidence class:** source-verified (stale reference)
- **File / symbol:** `src/farmbench/tools/registry/foundation.ts:824`
- **Why:** The implementation notes say "the quality tool omits seasonality". Current
  `get_apiary_quality` returns `varroaSeasonFactor` (`:824`) and `miteDynamics` (`:826`).
- **Exact fix:** Update the notes and matching audit doc; do not change code.
- **Positive regression:** the tool payload contains `varroaSeasonFactor`.
- **Negative regression:** no behavior changes.
- **Re-verified:** `src/farmbench/tools/registry/foundation.ts:824-825` (source-verified) returns
  `varroaSeasonFactor`; the same readout now also exists at
  `src/farmbench/engine/observe-views.ts:2796-2797`.

---

## F39-3 - Four different mite thresholds across one loop

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:884` (alert watch 0.1),
  `src/farmbench/engine/bees.ts:327` (`WINTER_RISK_MITE_THRESHOLD` 0.25),
  `src/farmbench/tools/registry/foundation.ts:830` (`treatmentWindowOpen` 0.3),
  `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD` (0.5)
- **Why:** An agent sees an alert at 0.1, a winter-risk flag at 0.25, a tool "treatment window
  open" at 0.3 and actual health damage at 0.5. These are not documented as distinct bands, so an
  agent cannot tell which number is the action threshold. The 0.3 literal is a second, private
  copy that drifts from the engine constant.
- **Exact fix:** Publish one named band table (e.g. `MITE_WATCH = 0.1`, `MITE_WINTER_RISK = 0.25`,
  `MITE_TREAT = 0.3`, `MITE_DAMAGE = 0.5`) in `bees-mite-constants.ts`, import it everywhere, and
  include the band names in the alert and tool payloads.
- **Positive regression:** changing the shared constant moves the alert, the tool and the health
  debit together.
- **Negative regression:** no magic 0.3 literal remains in `foundation.ts`.
- **Correction (enhancement pass):** `src/farmbench/engine/observe-views.ts:2835-2836` publishes a
  *second* `treatmentWindowOpen` computed at `WINTER_RISK_MITE_THRESHOLD` (0.25), while
  `src/farmbench/tools/registry/foundation.ts:830` uses the literal 0.3 (source-verified). The scope
  is therefore larger than four thresholds: five cutoffs across six sites (0.1 alert watch, 0.25
  winter risk, 0.25 observation window, 0.3 foundation window, 0.5 damage gate). The fix must
  converge both `treatmentWindowOpen` definitions on the same named band set.

---

## F39-4 - Catalog mite rate is scaled 26x and no threshold-day projection is published

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:63` (`MITE_SEASONAL_GAIN`),
  `src/farmbench/tools/registry/foundation.ts:828` (`predictedThresholdDay: null`)
- **Why:** `daily_mite_growth` (0.001) is multiplied by `MITE_SEASONAL_GAIN` (26) at peak, so the
  catalog value is not the effective daily rate and an agent reading the catalog underestimates
  growth 26x. `miteDynamics.predictedThresholdDay` is hard-coded to `null`, so there is no forward
  warning of when the 0.5 damage gate is reached.
- **Exact fix:** Derive the effective peak rate from `varroaSeasonFactor` and expose it, and compute
  `predictedThresholdDay` by projecting `miteLevel` forward with the current seasonal factor and
  health feedback until it crosses the damage threshold (return the day, or `null` when already
  past). Document that the catalog rate is a base and the season multiplier is applied.
- **Positive regression:** a colony at 0.4 in July shows a near-term threshold day; one at 0.05 in
  December shows a distant or null day.
- **Negative regression:** the actual mite growth numbers are unchanged.
- **Re-verified:** `MITE_SEASONAL_GAIN = 26` at `src/farmbench/engine/bees.ts:63` and
  `predictedThresholdDay: null` at `src/farmbench/tools/registry/foundation.ts:828`
  (source-verified); the same null is hard-coded at
  `src/farmbench/engine/observe-views.ts:2834`, so the projection gap spans both read surfaces.

---

## New findings (enhancement pass)

## NEW-01 - Season-factor readout omits the thermal term the growth model uses

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:883`
  (`varroaSeasonFactor(state.clock.day)`), `src/farmbench/engine/observe-views.ts:2796-2797`,
  versus `src/farmbench/engine/bees.ts:1226` (`varroaSeasonFactor(day, wx.tMaxC)`),
  `src/farmbench/tools/registry/foundation.ts:824-825` and
  `src/farmbench/engine/apiary-quality.ts:93-103`.
- **Why:** `varroaSeasonFactor(day, tMaxC)` multiplies the seasonal Gaussian by the thermal term
  `0.5 + 0.5 * clamp((tMaxC - 5) / 20)`, which can halve the factor, but the alert severity branch
  and the observation readout call it without `tMaxC`. The published "brood season %" therefore
  understates (by up to 2x) the factor actually driving mite growth, and the alert's
  `varroaSeason >= 0.7` branch can disagree with the growth path on cool days.
- **Exact fix:** Pass the day's `tMaxC` everywhere the factor is published or used for gating
  (alert, observation, tool) through one helper that takes the weather view.
- **Positive regression:** on a cool summer day the alert/observation season % equals the growth
  path's factor.
- **Negative regression:** on a warm day the factor is unchanged.

---

## Enhancement pass summary

- F39-1: **Confirmed** - `bees.ts:883-897`; season drives severity/message, not the gate.
- F39-2: **Confirmed** - `foundation.ts:824-825`; `observe-views.ts:2796-2797`.
- F39-3: **Corrected** - scope expanded to a second `treatmentWindowOpen` at
  `observe-views.ts:2835-2836` (0.25 vs `foundation.ts:830`'s 0.3).
- F39-4: **Confirmed** - `bees.ts:63`; `foundation.ts:828`; `observe-views.ts:2834`.
- NEW-01: **New** - Low; season readout omits the thermal term.
- Counts: confirmed 3, corrected 1, invalidated 0, new 1. Verdict unchanged: Partially functional.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F39-1 | Medium | OPEN | `src/farmbench/engine/bees.ts:883-897` still gates on load only (`miteLevel > MITE_HEALTH_DEBIT_THRESHOLD / 5`); season feeds severity/message, not the gate. No register fix. |
| F39-2 | Low | OPEN | The stale caveat still lives at `prompts/environmental-prompts/39-mite-seasonality-farmer.md:57` ("quality tool omits seasonality") while `src/farmbench/tools/registry/foundation.ts:853-854` now publishes `varroaSeasonFactor`. Doc fix outstanding. |
| F39-3 | Medium | OPEN | Five cutoffs still live across six sites: 0.1 `bees.ts:884`, 0.25 `bees.ts:327`/`:887`, 0.25 `observe-views.ts:2836`, 0.3 literal `foundation.ts:858-859`, 0.5 `bees-mite-constants.ts:4`. No named band table. |
| F39-4 | Medium | OPEN | `MITE_SEASONAL_GAIN = 26` at `bees.ts:63`; `predictedThresholdDay: null` hard-coded at `foundation.ts:857` and `observe-views.ts:2834`. Effective rate/projection not published. |
| NEW-01 | Low | OPEN | `varroaSeasonFactor` called without `tMaxC` at `bees.ts:883` and `observe-views.ts:2797`, but with it at `bees.ts:1226` and `foundation.ts:853-854`; the thermal term is omitted from the readouts. |
<!-- closure-pass:end -->
