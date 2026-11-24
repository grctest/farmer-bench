# Stage 2 — Profiles

Target pests, efficacy, cost and persistence must be agent-readable.

## Intended behavior

`lat.md/precision-agronomy.md#Beneficial insects` describes the profiles.

## What works now (source-verified)

- `BENEFICIAL_PROFILES` carries `targetPestIds`, `efficacy`, `costCentsPerAcre` and `persistenceDays` (`src/farmbench/engine/beneficials.ts:15-51`) and is validated by `isBeneficialId` (`:60-62`).

## What is broken or missing now

- **BIF-02:** the catalog is internal to source; no read tool exposes it.

## Exact fixes

1. Register a read-only profile projection returning all four fields plus provenance.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
