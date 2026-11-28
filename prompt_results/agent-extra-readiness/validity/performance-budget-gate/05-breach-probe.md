# Stage 5 — Breach probe

Verdict: works at script level; does not reach a publish/no-publish report. Evidence: source-verified + runtime-probed.

`comparePerformanceProfile` is the only breach detector against `PERFORMANCE_BASELINE`. Inline probe over current source:

- within tolerance → `{pass:true,failures:[]}`
- `grid_night_close.p95Ms = 301` (limit `ceil(100*3)=300`) → `{pass:false,failures:["grid_night_close: p95 301ms > 300ms"]}`
- a sample with `parity.pass !== true` also produces a `parity mismatch` failure.

Effect chain: in `--self-check`, `performanceParity.pass` feeds `harnessPass` and `pass`, so the script exits 1 — a real blocked release step through `RELEASE_COMMANDS`. In `--collect`, it feeds `publishable`. But `report.publishable` (the V1–V10 decision) is unchanged, and `evaluatePublicationGate` (the `validity` CLI publish path) never runs this probe (P14-F1).

An agent cannot inflate a live p95 through the public tool surface; the probe is a module-level/CLI observation, not a dispatcher action.
