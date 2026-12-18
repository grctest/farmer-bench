# Evidence and gates

Docs: `lat.md/validity.md`, `lat.md/validity-evidence.md`,
`lat.md/scoring.md#Rankability and validity gates`.
Source: `src/farmbench/validity/metamorphic.ts`,
`src/farmbench/validity/nightly-harness.ts`,
`src/farmbench/validity/gates.ts`,
`src/farmbench/validity/calibration.ts`,
`src/farmbench/engine/verification.ts`.

Evidence class: source-verified (this session). The harnesses themselves were
**not rerun** - the brief forbids test/benchmark suites, and a nightly harness
is a benchmark-scale run.

## Metamorphic coverage

`METAMORPHIC_RELATIONS` (`metamorphic.ts:169`) declares 12 relations and
`REQUIRED_METAMORPHIC_IDS` (`metamorphic.ts:424`) enumerates exactly 12 required
ids: gdd-warming, planting-optimum, feed-milk-monotone, feed-gain-monotone,
roundtrip-nonpositive, drained-relief, frost-monotone, lodging-monotone,
vpd-ordering, retention-ordering, shatter-delay, overstock-monotone.
`assertMetamorphicCoverage` (`metamorphic.ts:541`) fails closed on a missing or
duplicated id, and `runMetamorphicSuite` (`metamorphic.ts:234`) executes the
same declarative list. Coverage is therefore structural, not a hand count.

## Nightly harness

`NIGHTLY_EXAMPLE_COUNT = 20_000` and `NIGHTLY_DRIVER_SAMPLES = 2`
(`nightly-harness.ts:66-69`). `runNightlyHarness` folds randomized examples,
driver determinism/bands, exploit margins, metamorphic failures and
end-to-end create/advance/score checks; a report is `blocked` on zero samples,
a failure, non-determinism, an out-of-band driver, or - with `requireMinimums` -
a below-minimum count (`nightly-harness.ts:333-375`).
`buildNightlyArtifact` wraps the report with `schemaVersion` and a canonical
`reportHash` instead of a pass/fail bit, so the artifact is evidence rather than
a verdict.

## Publication gates

`ValidityGateId` (`gates.ts:25`) is V1-V13. `MANDATORY_GATE_IDS`
(`gates.ts:325`) is V1-V9 plus V13; `STRICT_RELEASE_GATE_IDS` (`gates.ts:340`)
is all of V1-V13, so V10 (ranked sample sufficiency), V11 (nightly harness and
baseline) and V12 (seed disclosure and prompt parity) are required only under
the strict profile. `evaluateValidityGates` (`gates.ts:472`) fails closed when
an evidence section is missing; V1 and V3 demand independent verifiers, so
fairness and archive evidence are recomputed rather than trusted.

## Calibration

`CALIBRATION_ACCEPTANCE_BLOCKERS` (`calibration.ts:314`) lists three
deliberately red acceptance blockers, each `needsOperatorData: true`:
`market-analyst-accuracy` and `market-analyst-bias` (missing observation,
information domain) and `waterlogging-onset` (unreviewed deviation, agronomy
domain). `CALIBRATION_BANDS` (`calibration.ts:396`) holds the bands and
`evaluateCalibrationBands` checks evidence against them with fail-closed
deviation reviews. The blockers are published as red rather than waived, which
is the honest state: V8 cannot pass on those bands without operator data.

## Evidence artifact

`docs/reference/scripted-year-baseline.json` is the committed reference artifact
(the reference-year checker recomputes its lens deltas and profit prose). It was
read as an artifact, not regenerated - regenerating it to hide a divergence is
explicitly forbidden by the prompt.

## Verdict

**Guarded**: the published evidence chain matches the gate definitions in
source, and the remaining calibration blockers are explicitly published as red
rather than silently passed.
