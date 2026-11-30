# Stage 3 — Dump decisions

Purpose: check dump notices correspond to real milk removal. **Verdict: working**

## Design intent

`lat.md/livestock.md#Dairy and processing`:65.

## Source verification

- `dairy-operations.ts:317-330` graded `tankDumpShare`; `:375-394` `tankDumpNotice` `[source-verified]`.
- `livestock-tick-helpers.ts:516,533` zeroes product units at full dump and scales otherwise `[source-verified]`.

## What works

Dump decisions are graded and settle real inventory loss.

## What is broken or missing for an AI agent

No enabling tool on the full-dump sale rejection (F4).

## How to fix

See F4.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Forced dumps remove saleable milk through a graded gate and a notice. Governing symbols re-verified in `src/`: `headWeightedTankTempC`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `headWeightedTankTempC` has no live caller yet, so the status dump share is still binary and no action ends a cooler failure.
