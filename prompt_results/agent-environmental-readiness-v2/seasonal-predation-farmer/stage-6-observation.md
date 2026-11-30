# Stage 6 — Observation

Purpose: check risk bands, introductions and hygiene alerts surface before losses. **Verdict: partial**

## Design intent

`lat.md/tool-domains.md#Schema fallbacks`:47.

## Source verification

- `observe-views.ts:1980-1984` risk band `[source-verified]`.
- `foundation.ts:525-530` divergent band `[source-verified]`.

## What works

A forward nightly-risk band is published.

## What is broken or missing for an AI agent

Flags, loss cents and a unified band are missing.

## How to fix

See F2, F4, F5.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Seasonal band now surfaces, but flags/losses and duplicate bands remain (F2,F4,F5). Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`. Leading caveat: [Medium] two divergent risk projections remain and realized loss is not attributed in observation.
