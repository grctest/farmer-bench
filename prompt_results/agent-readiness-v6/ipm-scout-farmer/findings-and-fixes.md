# Findings and fixes - IPM scout farmer

Ranked Critical / High / Medium / Low. Counts after the enhancement pass:
Critical 0, High 1, Medium 2, Low 3 (original: Critical 0, High 1, Medium 1, Low 3).

## F-40-1 (High, confirmed; scope corrected) - Resistance gate is mode-blind, blocking rotation

- Severity: **High**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision` (`:31-34`) and `#sprayThresholdBlock` (`:256-268`); `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:617-726`).
- Re-verified: `sprayResistanceDecision` still takes no product, returns the all-mode peak and blocks at `SPRAY_RESISTANCE_GATE = 0.9` (`field-work-resistance.ts:24,31-34`); `sprayThresholdBlock` calls it without the booked product (`:256-268`); `fieldMoaResistance` still returns the peak over every mode (`agronomy.ts:721-725`). (source-verified)
- Scope correction: the same all-mode peak is not only the booking gate. It also drives the spray-efficacy penalty in the Night quality pass (`agronomy.ts:1653`, `Math.min(0.5, fieldMoaResistance(...))`), the weed-labelled alerts in `weedRiskView` (`src/farmbench/tools/registry/observability.ts:408,421-432`, codes `WEED_RESISTANCE_LIMIT`/`WEED_RESISTANCE_BUILDING` even for insecticide/fungicide modes), the observation alert (`src/farmbench/engine/observe-alerts.ts:2148-2162`) and the field invariant (`src/farmbench/engine/state/invariants.ts:637-640`). A rotated program is therefore penalised at every read, not just at booking.
- Why: `fieldMoaResistance` returns the peak factor over every mode, and the gate
  blocks when that peak is >= 0.9 without considering which product the agent is
  about to apply. A field with high resistance in mode A is refused for mode B,
  so the persona's core strategy - rotate modes before resistance bites - fails
  exactly when it is needed. It also gives a misleading `enablingTool:
  'scout_field'` for a problem scouting cannot fix.
- Exact fix: pass the booked product into the decision, derive its mode via
  `productMode`/`sprayModeOfAction`, and evaluate resistance for that mode only
  (e.g. `fieldMoaResistanceForMode(workOrders, fieldId, mode)`); keep the peak as
  an advisory field, and return `RESISTANCE_LIMIT` with `enablingTool` naming a
  non-chemical alternative when the booked mode itself is saturated.
- Improved fix: also make the non-booking consumers mode-aware or mode-neutral.
  Expose per-mode factors (and the peak) from `fieldMoaResistance`, use the
  chemistry actually applied (or the settled profile's guild) for the
  `fieldPestQuality` efficacy penalty instead of the peak, and stop publishing
  `WEED_RESISTANCE_*` codes for non-weed resistance in `weedRiskView`. Keep the
  peak readout for advisory display and the invariant band check.
- Positive regression: field with mode A at 0.95 can still book a mode B spray.
- Negative regression: a mode A spray is still refused at 0.95, and a rotated
  program cannot drive any single mode past the gate unnoticed.

## F-40-2 (Medium, confirmed) - Beneficial releases do not stack

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/beneficials.ts#beneficialSuppression` (`:360-383`), `#beneficialFieldFactor` (`:283-303`), `#MAX_BENEFICIAL_RELEASES_PER_FIELD` (`:63`).
- Re-verified: both helpers still take `Math.max` of efficacy across active releases (`beneficials.ts:377,298`), so a second release against the same pest changes the factor by zero. The six-release cap is still active-only (`:63,156`). (source-verified)
- Why: suppression returns `max(efficacy)` across active releases, so a second
  release against the same pest costs cash and consumes an inventory lot while
  changing the damage factor by zero. The six-release cap implies stacking was
  intended.
- Exact fix: combine efficacies multiplicatively
  (`factor *= 1 - efficacy`) before the floor, or refuse a redundant release with
  a specific code naming the already-active release.
- Fix assessment: valid as written, but it collides with F-40-3 - once efficacies
  combine multiplicatively, `MIN_SUPPRESSION` becomes binding and the two fixes
  should land together. The same helper feeds `fieldPestSuppression`
  (`agronomy.ts:814-832`), `activeBeneficialReleaseView` (`beneficials.ts:250-279`)
  and the release tool's returned `suppression` (`tools/registry/field-work.ts:1759-1765`),
  so the regression suite must cover all three consumers, not only settlement.
- Positive regression: two distinct beneficials targeting the same pest yield a
  lower damage factor than either alone.
- Negative regression: releases targeting different pests do not cross-suppress,
  and the active cap still counts only active records.

## F-40-3 (Low, confirmed) - `MIN_SUPPRESSION` floor is non-binding

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` (`:66`) with the profile table (`:24-57`).
- Re-verified: the largest published efficacy is still 0.4 (`parasitic_wasp`, `beneficials.ts:45`), so the helper never returns below `1 - 0.4 = 0.6`, above the 0.4 floor (`:382`). (source-verified)
- Why: the largest published efficacy is 0.4, so `1 - 0.4 = 0.6`, always above
  the 0.4 floor. The constant can never change a result, which hides intent and
  makes a later efficacy edit silently clamp.
- Exact fix: either delete the floor or set it from the documented maximum
  suppression policy and add a test that exercises an efficacy above 0.6.
- Fix assessment: valid, but the floor only becomes exercisable after the F-40-2
  stacking fix; land them together.
- Positive regression: a profile with efficacy 0.7 returns the intended floored factor.
- Negative regression: current profiles keep their exact factors.

## F-40-4 (Low, confirmed) - Dead `advisory` option in `pestPressureComponents`

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/agronomy.ts#pestPressureComponents` (`:873-890`).
- Re-verified: `advisory` is declared in the options type (`agronomy.ts:883`) and never read in the function body (`:896-981`); a grep for `advisory:` across `src/farmbench` finds no caller passing it to this function. (source-verified)
- Why: `options.advisory` is declared but never read, and no caller passes it
  (grep over `src/farmbench` finds only the declaration). It advertises a
  behavior that does not exist.
- Exact fix: remove the field, or implement the intended advisory scaling and
  wire it from the scouting path.
- Positive regression: advisory reads differ from settlement reads in the documented way.
- Negative regression: settlement reads are unchanged.

## F-40-5 (Low, confirmed) - Stale remediation note: H-40-1 is not reproducible

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: prompt note versus `src/farmbench/engine/pests.ts:936`, `src/farmbench/tools/registry/field-work-advisory.ts:232`, `src/farmbench/engine/observe-alerts.ts:1930`, `src/farmbench/engine/crop-zones.ts:1645`, `src/farmbench/engine/agronomy.ts:1973`.
- Re-verified: `pestDegreeDayPressure` has three callers (`pests.ts:936` inside `pestAdvisoryPressure`, `field-work-advisory.ts:232`, `observe-alerts.ts:1930`), and `diseaseInfectionPressure` is called from `crop-zones.ts:1648` with its result written to stand telemetry at `agronomy.ts:1973-1975`. The prompt's "Still open (High): H-40-1" note (`prompts/scenario-prompts/40-ipm-scout-farmer.md:82`) is stale. (source-verified)
- Why: the note claims `pestDegreeDayPressure` has no caller and advisory
  pressure never reaches stand infection state. Current source shows three
  callers and a separate live `diseaseInfectionPressure` -> telemetry path.
  Keeping the stale note misleads the next agent into re-fixing a resolved issue.
- Exact fix: update the remediation state entry to resolved with the current
  owner symbols; do not change engine code.
- Positive regression: a future audit reading the note is pointed at live code.
- Negative regression: no engine behavior changes (documentation only).

## New findings (enhancement pass)

## NEW-01 (Medium) - Persisted stand `infectionPressure` is never cleared, so a past peak drives advice, quality and harvest forever

- **Severity:** Medium
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/agronomy.ts:1973-1975` (telemetry only written when `infectionPressure > 0`); `src/farmbench/engine/crop-zones.ts#withStandTelemetry` (`:1533-1545`, merges only defined keys); consumers `src/farmbench/tools/registry/field-work-advisory.ts:164` (`input.stand.infectionPressure ?? pestAdvisoryPressure(...)`), `src/farmbench/engine/agronomy.ts:1610-1613,1669` (disease quality factor), and `src/farmbench/engine/crop-completion-harvest.ts:962-965,1008-1012` (Fusarium/DON and corn/soybean disease grade).
- **Why:** the Night pass spreads `infectionPressure` into the telemetry object only when it is strictly positive, and `withStandTelemetry` writes only the keys present in the patch. Nothing else ever removes or decays the field (grep over `src/farmbench` finds writers and readers, no clearer). Once a single infection event sets it, the last positive value survives for the life of the stand: the scouting advisory prefers it over the fresh degree-day/wetness model, the quality pass takes `Math.max(model, persisted)`, and harvest reads it for DON risk and grade. A wet week early in the season can therefore force a head-blight/DON outcome after weeks of dry weather, and the agent cannot see that the read is stale.
- **Exact fix:** write the field unconditionally (including `0`) in the telemetry patch, or teach `withStandTelemetry` to clear telemetry-managed keys when the patch omits them; alternatively persist `{ value, day }` and have every consumer ignore it after a bounded freshness window. Keep the harvest readers on the same freshness rule.
- **Positive regression:** pressure rises to 0.6 on day N, then the model returns 0 on day N+1; the persisted stand value returns to 0 and advice/quality/harvest stop using 0.6.
- **Negative regression:** while the model pressure stays at 0.4, the value persists across ticks and is still consumed by the advisory, quality and harvest paths; a new stand starts with no inherited value.

## Enhancement pass summary

| Finding | Disposition | Basis |
| --- | --- | --- |
| F-40-1 | Corrected (scope; High retained) | `field-work-resistance.ts:31-34,256-268`; `agronomy.ts:721-725,1653`; `observability.ts:408,421-432` |
| F-40-2 | Confirmed | `beneficials.ts:283-303,360-383` |
| F-40-3 | Confirmed | `beneficials.ts:24-57,66,382` |
| F-40-4 | Confirmed | `agronomy.ts:873-890,883`; no caller passes `advisory` |
| F-40-5 | Confirmed | `pests.ts:936`; `field-work-advisory.ts:232`; `observe-alerts.ts:1930`; `crop-zones.ts:1648`; `agronomy.ts:1973-1975` |
| NEW-01 | New (Medium) | `agronomy.ts:1973-1975`; `crop-zones.ts:1533-1545`; `field-work-advisory.ts:164`; `crop-completion-harvest.ts:962-965,1008-1012` |

Counts: 4 confirmed, 1 corrected, 0 invalidated, 1 new. Runtime not re-probed.
