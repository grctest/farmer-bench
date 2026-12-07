# Stage 6 - Baseline gate

Is baseline regression evidence evaluated and does it feed the V1-V9 decision via
`evaluateValidityGates`?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)` (`validity-gates.ts:628`, `:390`). |
| Registration/availability | Called in `--collect` when `--baseline` supplied; the release command passes `--baseline committed` (`release.ts:153`). |
| Handler | Recomputes from committed seeds instead of trusting supplied NAV/hashes (`validity-gates.ts:626-628`). |
| Engine mutation | Runs reference simulations. |
| Scheduler/Night caller | Release validity step. |
| Persisted state/invariants | `baselineGate` stored in the collection artifact (`:680`) and copied to `release.json` (`release.ts:503-505`). |
| Observation/alert | Non-zero exit when `!baselineGate.pass` (`validity-gates.ts:687`). |
| Ledger/NAV | Baseline NAV is recomputed. |
| Source symbol | `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` |
| Evidence class | source-verified |

## Trace

The baseline gate is evaluated on the release path and its failure makes the script exit 1.
It is, however, **not** folded into the `publishable` field: `publishable` is
`report.publishable && verifiersSatisfied && performanceParity.pass` (`validity-gates.ts:667-668`).
So `dist/validity-evidence-collection.json` can say `publishable: true` while the process
exited 1 on the baseline. Release stops on the exit code, but any downstream consumer of the
artifact would be misled. V11 (nightly) is separately folded in through the verifier, not
through this baseline.

## Result

Partially functional. Finding NHG-03 (Low).
