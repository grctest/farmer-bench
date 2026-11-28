# Stage 4 — Baseline compare

Verdict: works in scripts; advisory to the publication decision. Evidence: source-verified + runtime-probed.

`performance.ts#runPerformanceProfile:351-522` produces 7 labelled samples (scoring_full, grid_night_close with parity, phase_commit, archive_write, archive_verify, manifest_write, provider_day) with p50/p95/max, min/stdev, CPU, heap and machine metadata. `#comparePerformanceProfile:541-563` checks parity and `p95 > ceil(expectedP95Ms * 3)`, skipping labels with no committed expectation.

Live caller chain (new since the stale audit): `scripts/validity-gates.ts:38-41` import → `#runSelfCheck:278-279` and `#runCollection:576-577` → `performanceParity` field → `harnessPass:308` / `publishable:584`.

Probe: profile labels and p95s `scoring_full 1, grid 1 (parity true), phase_commit 2, archive_write 2, archive_verify 1, manifest_write 2, provider_day 78`; `performanceParity={pass:true,failures:[]}`. Inflated probe: `grid_night_close p95=301` → `{pass:false,failures:["grid_night_close: p95 301ms > 300ms"]}`.

Gap: `validityReleaseReport` and `evaluatePublicationGate` never see this comparison (P14-F1).
