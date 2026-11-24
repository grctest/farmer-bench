# Stage 4 — Termination

Termination must bank the per-cover N credit and residue without stale signals.

## Intended behavior

`lat.md/nutrient-herd-detail.md#Recommendations` and the prompt describe N credit and timing.

## What works now (source-verified)

- **IG-9 FIXED (partial):** `terminateIntercrop` banks the per-species credit (`src/farmbench/engine/intercropping.ts:257-270`); per-zone commitment uses `applyLimeToZones` (`src/farmbench/engine/crop-zone-commit.ts:447`).
- **IG-5 FIXED:** `coverTerminationReady` gates alerts and levers (`src/farmbench/engine/observe-alerts.ts:958`; `src/farmbench/engine/profit-opportunities.ts:400,562`).

## What is broken or missing now

- Zoned termination still lacks per-profile N-credit parity with the whole-field path (IG-9 residual).

## Exact fixes

1. Unify both paths on `INTERCROP_PROFILES[id].nitrogenCreditKgHa` weighted by zone acres.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
