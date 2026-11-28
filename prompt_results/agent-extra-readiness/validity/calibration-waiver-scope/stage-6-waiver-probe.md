# Stage 6 — Waiver probe

Attaching an out-of-range or wrong-sourceVersion review must not keep a band green.

## What works

[runtime-probed] using the first committed review as the template: `goodFound=true`; `expired=true` (asOf 2099-01-01); `outOfRange=true` (observed above `observedMax`); `wrongSourceVersion=true` (different `sourceId`). `calibrationAcceptanceGate` on 91 bands with no observations returned `status:"blocked"` (2 missing in the canonical run).

## What is broken or missing for an AI agent

No open defect in the waiver probe. The stale HIGH finding "expired/out-of-range/wrong-source still accepted" is fixed.

## How to fix it

Promote the ad-hoc harness into a permanent unit test covering all four scope dimensions and the `accept`/`reject` decision transition.

## Evidence

[runtime-probed] harness waiver block; `evidence/waiver-probe.json`. [committed-artifact] scope fix `d65e9624`.
