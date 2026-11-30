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

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: `sellLivestockProduct` mutates inventory and settles revenue; validation hides field paths (F3). Governing symbols re-verified in `src/`: `procedureAdjustedSaleCents`, `MOVEMENT_RECORD_CAP`. Leading caveat: [Medium] herd-status projections still disagree with observation and there is no pre-emptive reschedule action.
