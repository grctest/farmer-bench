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

That note is stale as of 2026-12-31: `tests/unit/manure-fixes-gates.test.ts` now
passes (5/5) because the winter session helper builds a consistent clock through
`clockAtTick`.

## Implementation status (2026-12-31)

Both findings are fixed in the current tree and re-verified with a fresh
fixed-seed probe and new regression tests.

### F1 — Medium: state DNR variance now lifts the frozen-soil cut

- **Status:** Implemented and verified.
- **Files and symbols changed:** `src/farmbench/tools/registry/manure.ts#applyManure`
  — the calibrated-winter branch now captures the state-resolved exemption
  (`winterVarianceActive = manureVarianceActive(state, state.clock.yearIndex)`)
  and the duplicate `field.soil.temperatureC <= 0` cut runs only when
  `!winterVarianceActive`.
- **Evidence:** post-fix probe scenario C (`issue_dnr_variance` then `apply_manure`
  at −1 °C) returns `efficacyFactor: 1.0`, no `frozen_ground` warning and no
  `manure_frozen` violation (was `0.5` + `manure_frozen`). New regression
  `tests/unit/manure-variance-runoff-dedupe.test.ts > an authorised frozen-ground
  spread keeps full efficacy and records nothing`; the companion test
  `without a variance the frozen-soil cut still fires` pins the unauthorised case.
- **Intentional behavior change:** a frozen-soil spread covered by a current-year
  state variance is no longer penalised by the second frozen-ground gate. The
  winter rule, setback, incorporation, heavy-rain and freeboard gates are unchanged.

### F2 — Low: one application records one `manure_runoff` violation

- **Status:** Implemented and verified.
- **Files and symbols changed:** `src/farmbench/tools/registry/manure.ts#applyManure`
  — the heavy-rain, unknown-setback, setback-breach, late-incorporation and
  unsafe-freeboard cuts now accumulate `runoffReasons` and record a single
  `manure_runoff` violation after the efficacy loop, with `reason` joining every
  triggered cut. `src/farmbench/engine/compliance.ts#recordViolation` and
  `src/farmbench/engine/state/compliance-state.ts#ComplianceViolation` carry the
  optional `reason`. `src/farmbench/engine/manure-storage.ts#applyFinishedCompost`
  applies the same single-record accumulation to its setback cuts.
- **Evidence:** post-fix probe scenario F now records one `manure_runoff`
  (`VIOL-0-350-1`, `reason: setback_breach:stream_waterbody+incorporation_late:surface_manure_past_4_days`)
  while `efficacyFactor` stays multiplicative at `0.35`. Regression
  `tests/unit/manure-variance-runoff-dedupe.test.ts > setback breach plus late
  incorporation records a single manure_runoff`.
- **Intentional behavior change:** two cuts in one spread produce one recorded
  violation carrying both reasons instead of two violations. Distinct spreads on
  the same day still record separately (the record is emitted per `apply_manure`
  call).

### Probe note

The original `probes/probe-frozen-ground-variance.seed1.ts` passes a fractional
`manure_kg` (3,785.411784). The whole-kilogram boundary validator landed after the
audit, so that script now returns `VALIDATION_ERROR` before the gate logic. A new
probe with whole-kilogram mass, `probes/probe-frozen-ground-variance.postfix.seed1.ts`
(+ `.out`), reproduces all eight scenarios against the fixed code.


