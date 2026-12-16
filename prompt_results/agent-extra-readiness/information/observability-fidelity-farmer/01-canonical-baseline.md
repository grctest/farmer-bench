# Stage 1 — Canonical baseline

Question: capture canonical state for a fixed `--seed 1` before any fidelity transformation is applied.

## What works

- `src/farmbench/runner/observability.ts#applyObservability` returns the input observation object unchanged when `level === 'full'` (source-verified, line 190). No copy, no mutation.
- The canonical state itself is `FarmState`, reached through `src/farmbench/engine/facade.ts#createRun`/`#snapshot`; the observability module imports only `Observation` types from `engine/observe.ts` and never `FarmState`, so it structurally cannot touch canonical state (source-verified imports, lines 1–14).

## What is broken or missing

- Nothing; the baseline is the untouched observation.

## Evidence

- Source-verified: `observability.ts` lines 1–14, 185–194.
