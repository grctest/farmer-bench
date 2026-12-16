# Stage 8 — Evidence and settlement

Question: does the named probe show the renamed run settling to the same canonical state, or a silently different one?

## What works

- The CLI exposes `--perturbation` through the run spec parser and settings (`src/farmbench/cli/args.ts`, `src/farmbench/settings.ts#resolveRunSettings`), so `farmbench run --seed 1 --perturbation renamed` is a runnable operator command (source-verified).
- The dispatcher/transcript evidence records canonical call names and argument hashes, which is exactly what a baseline-vs-renamed diff would compare.

## What is broken or missing

- No committed artifact records such a diff, and no verifier performs it (Stage 6). The round trip is argued from code, not measured.
- A full CLI probe was not run in this audit: `run` needs a driver, and `scripted_farm_year` would take a full simulated year; no targeted test was indispensable given the pure translation functions.

## Evidence

- Source-verified: CLI spec wiring; `perturbation.ts`; `session.ts`. Committed-artifact: no perturbation probe exists.
