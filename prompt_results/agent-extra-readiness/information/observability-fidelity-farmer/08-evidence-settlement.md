# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that fidelity is view-only, or does it leak into state?

## What works

- The architecture gate (`scripts/check-architecture.ts` + `src/farmbench/core/layer-table.ts`) forbids the engine importing the runner where the projection lives, so a leak in the wrong direction fails a gate.
- The projection is deterministic, so two runs at the same level produce byte-identical views; `ObservabilityReport.reportKey` groups results by configuration.

## What is broken or missing

- No committed artifact runs the same seed at two fidelity levels and compares hashes; the guarantee is enforced by code structure and tests, not by a published A/B (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`).
- No probe was executed in this audit.

## Evidence

- Source-verified layer rule; committed lens registry has no observability lens.
