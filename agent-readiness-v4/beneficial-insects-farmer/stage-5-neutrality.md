# Stage 5 — Neutrality

Runs without releases must stay bit-identical.

## Intended behavior

The prompt requires trailing-factor discipline: no release means factor exactly 1.

## What works now (source-verified)

- `beneficialFieldFactor` returns 1 when no active release produces a profile (`src/farmbench/engine/beneficials.ts:132-156`), and `beneficialSuppression` returns 1 when no release targets the pest (`:182-184`). No hidden default changes state.

## What is broken or missing now

- No structural break found (BIF-08 verified working, not re-probed in v4).

## Exact fixes

1. None; preserve the no-release fidelity regression.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
