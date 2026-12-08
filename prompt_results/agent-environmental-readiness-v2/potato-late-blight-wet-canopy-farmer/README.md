# Potato late-blight wet-canopy farmer — readiness audit

Narrow lens: mild wet canopy days and prior potato seasons drive late-blight
pressure into potato quality and harvest grading. This directory maps the
agent's 365-day operational loop to the real code and states what works, what
is broken, and how to fix it.

## Overall verdict: Partially functional

Enhancement pass: original verdict `Partially functional` -> enhanced verdict
`Partially functional` (unchanged; the intervention feedback gap is still
source-verified). Counts after re-verification: confirmed 4, corrected 1,
invalidated 0, new 2.

The pressure → quality → grade chain is live and source-verified. The weakest
links are (a) intervention does not change persisted blight pressure, only the
harvest timing multiplier, and (b) there is no paired fixed-seed counterfactual
for this lens (the generic lens harness at
`runner/lifecycle-drivers-environmental.ts:1611` has no potato-blight entry) to
prove the profit claim.

- Technical result: pressure is computed nightly from seeded weather and
  rotation memory, persisted on the field, applied to stand quality, re-read at
  harvest by the cure and timing paths, and priced through grade discounts.
- Economic result: the grade/value path exists and is reachable, but the
  "protected field earns more" counterfactual is **not re-probed** in this
  environment (fixed evidence setup, no runtime probe). Economic verdict is
  therefore **not verifiable** from source alone.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Pressure | [stage-2-pressure.md](stage-2-pressure.md) | Functional |
| 3 Intervention | [stage-3-intervention.md](stage-3-intervention.md) | Partially functional |
| 4 Quality | [stage-4-quality.md](stage-4-quality.md) | Functional |
| 5 Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0,
High 1, Medium 3, Low 3 (after the enhancement pass).

## Evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime status: **not re-probed**. Evidence classes used:
source-verified (file:line) and committed-artifact. No dispatcher probe was
authorized or run.

## Citing docs and source

- `lat.md/crops.md#Crop quality and rotation memory`
- `lat.md/precision-agronomy.md#Pest pressure`
- `lat.md/weather.md#Daily weather`
- `lat.md/crops.md#Yield and harvest`
- Source: `src/farmbench/engine/crop-quality.ts`,
  `src/farmbench/engine/agronomy.ts`,
  `src/farmbench/engine/crop-completion-harvest.ts`,
  `src/farmbench/tools/registry/field-work.ts`.
