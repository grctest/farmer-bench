# Stage 2 — Baseline snapshot

Question: at the start of a `--seed 1` season, snapshot every id set through the harness.

## What works

- Opening ids are built by `src/farmbench/engine/scenario.ts#buildStartingState` from catalog rows and deterministic prefixes (`F-001`, `M-001`, `H-001`, `L-…`, `P-…`), and `createRun` validates the opening state through the hub before returning (`facade.ts#createRun`).
- `stateHash`/`snapshot` give a canonical, reproducible baseline for any seed, so a harness can record the id sets exactly.

## What is broken or missing

- Nothing; the baseline is deterministic and validated.

## Evidence

- Source-verified: `facade.ts#createRun`; `scenario.ts#buildStartingState`.
