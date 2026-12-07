# Findings and fixes - mite seasonality

Ranked by severity. Counts: **Critical 0, High 0, Medium 3, Low 1.**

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
