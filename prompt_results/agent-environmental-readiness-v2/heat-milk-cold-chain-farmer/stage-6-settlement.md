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

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Milk sales settle real revenue with dump/spoilage deductions; rejection lacks enabling tool (F4). Governing symbols re-verified in `src/`: `headWeightedTankTempC`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `headWeightedTankTempC` has no live caller yet, so the status dump share is still binary and no action ends a cooler failure.
