# Findings and fixes - IPM scout farmer

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 3.

## F-40-1 - Resistance gate is mode-blind, blocking rotation

- Severity: **High**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision` (`:31-34`) and `#sprayThresholdBlock` (`:256-268`); `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:617-726`).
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
- Positive regression: field with mode A at 0.95 can still book a mode B spray.
- Negative regression: a mode A spray is still refused at 0.95, and a rotated
  program cannot drive any single mode past the gate unnoticed.

## F-40-2 - Beneficial releases do not stack

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/beneficials.ts#beneficialSuppression` (`:360-383`), `#beneficialFieldFactor` (`:283-303`), `#MAX_BENEFICIAL_RELEASES_PER_FIELD` (`:63`).
- Why: suppression returns `max(efficacy)` across active releases, so a second
  release against the same pest costs cash and consumes an inventory lot while
  changing the damage factor by zero. The six-release cap implies stacking was
  intended.
- Exact fix: combine efficacies multiplicatively
  (`factor *= 1 - efficacy`) before the floor, or refuse a redundant release with
  a specific code naming the already-active release.
- Positive regression: two distinct beneficials targeting the same pest yield a
  lower damage factor than either alone.
- Negative regression: releases targeting different pests do not cross-suppress,
  and the active cap still counts only active records.

## F-40-3 - `MIN_SUPPRESSION` floor is non-binding

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` (`:66`) with the profile table (`:24-57`).
- Why: the largest published efficacy is 0.4, so `1 - 0.4 = 0.6`, always above
  the 0.4 floor. The constant can never change a result, which hides intent and
  makes a later efficacy edit silently clamp.
- Exact fix: either delete the floor or set it from the documented maximum
  suppression policy and add a test that exercises an efficacy above 0.6.
- Positive regression: a profile with efficacy 0.7 returns the intended floored factor.
- Negative regression: current profiles keep their exact factors.

## F-40-4 - Dead `advisory` option in `pestPressureComponents`

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/agronomy.ts#pestPressureComponents` (`:873-890`).
- Why: `options.advisory` is declared but never read, and no caller passes it
  (grep over `src/farmbench` finds only the declaration). It advertises a
  behavior that does not exist.
- Exact fix: remove the field, or implement the intended advisory scaling and
  wire it from the scouting path.
- Positive regression: advisory reads differ from settlement reads in the documented way.
- Negative regression: settlement reads are unchanged.

## F-40-5 - Stale remediation note: H-40-1 is not reproducible

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: prompt note versus `src/farmbench/engine/pests.ts:936`, `src/farmbench/tools/registry/field-work-advisory.ts:232`, `src/farmbench/engine/observe-alerts.ts:1930`, `src/farmbench/engine/crop-zones.ts:1645`, `src/farmbench/engine/agronomy.ts:1973`.
- Why: the note claims `pestDegreeDayPressure` has no caller and advisory
  pressure never reaches stand infection state. Current source shows three
  callers and a separate live `diseaseInfectionPressure` -> telemetry path.
  Keeping the stale note misleads the next agent into re-fixing a resolved issue.
- Exact fix: update the remediation state entry to resolved with the current
  owner symbols; do not change engine code.
- Positive regression: a future audit reading the note is pointed at live code.
- Negative regression: no engine behavior changes (documentation only).
