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
