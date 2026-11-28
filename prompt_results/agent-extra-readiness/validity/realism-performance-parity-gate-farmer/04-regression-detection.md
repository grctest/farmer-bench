# Stage 4 — Regression detection

Verdict: works in scripts; not in the publication report. Evidence: source-verified + runtime-probed.

`comparePerformanceProfile:541-563` fails on `p95 > ceil(expectedP95Ms * toleranceMultiplier)` or parity mismatch. Probe: inflating `grid_night_close.p95Ms` to 301 yields `{pass:false,failures:["grid_night_close: p95 301ms > 300ms"]}`; a scoring_full p95 of 751 yields the analogous 750 ms failure.

Caller chain: `scripts/validity-gates.ts:278-279` → `performanceParity` → `harnessPass:308` → `pass:327` → `--self-check` exit 1; `:576-584` → collection `publishable` → exit 1. Because `RELEASE_COMMANDS` runs `--self-check`, this now blocks the release validity step.

`validityReleaseReport` (`gates.ts:253-262`) and `evaluatePublicationGate` (`publish-gate.ts:28-74`) still ignore performance entirely, so the V1–V10 publication decision cannot name the regression.
