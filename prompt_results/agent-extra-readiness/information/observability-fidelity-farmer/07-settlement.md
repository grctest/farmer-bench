# Stage 7 — Settlement

**Question:** do cash, NAV and outcomes match across fidelity levels for the same seed and actions?

## What works

- `ToolEnvelope.navCents`/`stateHash` come from canonical session state, and `scoreFarmRun` reads canonical state; fidelity cannot reach them. `src/farmbench/runner/observability.ts#observabilityReportKey` groups artifacts by `level:seed` without leaking the raw seed to the agent. **[source-verified]**

## What is broken / missing

- No multi-level settlement diff was produced this re-run (bun unavailable). Source guarantees canonical parity; the committed `docs/reference/scripted-year-baseline.json` is single-level scripted evidence. **[committed-artifact]**

## How to fix

- Add a fixed-seed sweep that runs identical actions at `full`/`noisy`/`delayed`/`missing` and asserts equal terminal `navCents`, canonical hash and outcome.
