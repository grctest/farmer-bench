# Stage 6 — Observation

Purpose: check risk/discount signals surface in time to change the sale decision. **Verdict: partial**

## Design intent

`lat.md/tool-domains.md#Schema fallbacks`:47.

## Source verification

- `foundation.ts:518-533` duplicates `observe-views.ts:1972,1980,1990` projections `[source-verified]`.

## What works

A forward pickup-risk field exists in `get_herd_status`.

## What is broken or missing for an AI agent

Other duplicated fields can mislead a native caller.

## How to fix

See F1.

## Evidence

All `[source-verified]`.
