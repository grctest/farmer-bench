# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that fidelity is view-only, or does it leak into state?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Fidelity is part of run provenance, not rules | `run-provenance.ts:31`, `:69`, `:119` | source-verified |
| Scenario config uses the 3-level subset and maps `missing` to `full` | `scenario-library.ts:789-803` | committed-artifact |
| Documented four-level taxonomy | `lat.md/providers.md:43` | committed-artifact |
| No runtime year probe performed | no dispatcher probe authorized | not re-probed |

## Trace

- Tool/schema: full-season run.
- Registration/availability: `runScenario` / lifecycle drivers accept an `observability` label.
- Handler: simulation loop over canonical state.
- Engine mutation: unaffected by fidelity.
- Scheduler/Night caller: Night resolves on canonical state.
- Persisted state/invariants: provenance records the level; invariants run on state.
- Observation/alert: each round's prompt is the only fidelity consumer.
- Ledger/NAV: final outcome from state.
- Source symbol: `src/farmbench/runner/scenario-library.ts:789-803`, `src/farmbench/runner/run-provenance.ts:69`.
- Evidence class: source-verified for wiring; runtime evidence not collected.

## Result

Not verifiable at runtime in this environment. Source evidence shows fidelity is a provenance/presentation label, and the run-config layer deliberately collapses `missing` to `full`, which is a recorded mapping rather than a state leak. A full 365-day fixed-seed probe comparing canonical hashes per level remains the missing runtime evidence.
