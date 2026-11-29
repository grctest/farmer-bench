# Stage 6 — Settlement

Purpose: verify realized cost of dumps in cash. **Verdict: mostly works**

## Design intent

`lat.md/enterprise-economics.md` (sale paths); `lat.md/tool-catalog.md#Field and animals`:17.

## Source verification

- `registry-livestock-sales.ts:988-1026` computes and settles reduced revenue `[source-verified]`.
- `registry-livestock-sales.ts:996-1002` full-dump rejection `[source-verified]`.

## What works

Dumps cut realized revenue, not just notices.

## What is broken or missing for an AI agent

The rejection does not tell the agent which tool to call.

## How to fix

See F4.

## Evidence

All `[source-verified]`.
