# Stage 5 — Sale execution

Purpose: verify real inventory mutation and cash settlement. **Verdict: mostly works**

## Design intent

`lat.md/tool-catalog.md#Markets and logistics`:33.

## Source verification

- `registry-livestock-sales.ts` settles via catalog prices and ledger `[source-verified]`.
- Generated schema keys expose species/weight/channel/quantity args `[source-verified]`.

## What works

Sales are executable by native tool callers and settled.

## What is broken or missing for an AI agent

Opaque validation on rejection paths.

## How to fix

See F3.

## Evidence

All `[source-verified]`.
