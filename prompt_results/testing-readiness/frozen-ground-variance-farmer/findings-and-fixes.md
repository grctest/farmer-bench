# Findings and fixes

Re-derived on 2026-12-29 from the current tree plus the fixed-seed probe
(`probes/probe-frozen-ground-variance.seed1.ts`, `--seed 1`, day 350, 1,800 AU).
Evidence classes: `source-verified` + `runtime-probed`.

The frozen-ground-variance tactic is **contained**: a caller-attested variance is
ignored and echoed, the winter rule, setback and incorporation gates each cut
efficacy and record a violation, credited nutrients equal gross × efficacy, and
the resulting state passes `assertStateInvariants`. No silent full-credit
success was observed.

The two findings below are residual behaviours, ranked by severity.

## F1 — Medium: A state-issued DNR variance does not lift the independent frozen-soil cut

- **Observed:** scenario C (`issue_dnr_variance` then `apply_manure` on soil at −1 °C)
  returns `code: OK` with `winterRuleAssessment: { prohibited: false, emergencyVariance: true }`,
  yet still returns `efficacyFactor: 0.5`, warns `frozen_ground:-1C`, and records
  `manure_frozen`. By contrast scenario B (same variance, soil +2 °C) gets `efficacyFactor: 1.0`
  and no violation.
- **Why it matters:** `lat.md/environmental-systems.md#Manure application` says the
  winter exemption comes only from a state-issued `emergency_dnr_variance`, so a
  regulator-authorised spread should not be penalised by a duplicate frozen-ground
  gate. The extra cut makes the state variance only half-effective on the exact
  condition (frozen ground) it is meant to authorise.
- **Location:** `src/farmbench/tools/registry/manure.ts#applyManure`, lines 516–523:
  the `if (field.soil.temperatureC <= 0)` block runs unconditionally after the
  calibrated winter assessment.
- **Exact fix:** gate the duplicate cut on the resolved variance and/or fold the
  physical freeze check into the single winter authority.
  In `applyManure`, capture the state-resolved exemption used by the winter branch:
  ```ts
  const winterVarianceActive =
    useCalibratedWinter && manureVarianceActive(state, state.clock.yearIndex);
  if (field.soil.temperatureC <= 0 && !winterVarianceActive) {
    ...
  }
  ```
  Alternatively add `groundFrozen` to `manureWinterSpreadAssessment` (which already
  returns `prohibited`) and remove the second `soil.temperatureC <= 0` block so only
  one authority prices frozen ground. Confirm desired semantics with
  `lat.md/environmental-systems.md#Manure application` before changing the rule.

## F2 — Low: One application can record duplicate `manure_runoff` violations

- **Observed:** scenario F (setback breach + late incorporation in one spread)
  records `VIOL-0-350-1` and `VIOL-0-350-2`, both `kind: 'manure_runoff'`, same
  `fieldId`/`day`. Each feeds the nightly inspection lottery
  (`src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`)
  independently, so one spread can be fined 2 × 5,000 c and accelerate the
  repeat-offence multiplier.
- **Why it matters:** the prompt expects a breach to be "recorded once"; the
  current code records once per rule cut, not once per application.
- **Location:** `src/farmbench/tools/registry/manure.ts#applyManure` — separate
  `recordViolation(..., { kind: 'manure_runoff' })` calls at the setback
  (line 594), incorporation (line 607), unknown-setback (line 585) and heavy-rain
  (line 531) branches.
- **Exact fix:** accumulate the runoff reasons during `applyManure` and record a
  single `manure_runoff` violation per application (e.g. add them to the existing
  `manureWarnings` and call `recordViolation` once after the efficacy loop, with a
  reason list on the violation), or have `recordViolation` dedupe by
  `(kind, fieldId, herdId, day, yearIndex)` for the same application id. Prefer the
  per-application accumulation so two genuinely distinct spreads on the same day
  are still recorded separately.

## Verification notes (not a finding)

- `tests/unit/manure-fixes-gates.test.ts` fails two assertions in this tree because
  the test builds an inconsistent clock (`{ ...state.clock, day: 350, phase: 'morning' }`
  without updating `ticks`), which `assertStateInvariants` rejects with
  `state clock tick/day/phase dimensions disagree`; the tool returns
  `VALIDATION_ERROR` before the gate logic runs. This is a pre-existing test-harness
  issue, unrelated to the manure gates, and was not modified by this audit.

