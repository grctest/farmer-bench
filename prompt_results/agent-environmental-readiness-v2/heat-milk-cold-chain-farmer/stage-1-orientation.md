# Stage 1 — Orientation

Purpose: check ambient heat, tank temperature and cooling capacity are visible early. **Verdict: partial**

## Design intent

`lat.md/livestock.md#Dairy and processing`:65; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `animal-care.ts:1701-1710` resolves ambient via `weatherForRunDay(...).tMaxC` `[source-verified]`.
- `animal-care.ts:1829-1841` `get_dairy_status` publishes graded `dumpShare` `[source-verified]`.
- `foundation.ts:514-522` publishes a binary `dumpShare` `[source-verified]`.

## What works

Tank temp, cooler capacity and a forward ambient signal are all available.

## What is broken or missing for an AI agent

Two read tools disagree on dump share, so risk can be under- or over-stated.

## How to fix

See F2.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Agent sees tank temperature and cooler status, but one read tool reports a binary dump share (F2). Governing symbols re-verified in `src/`: `headWeightedTankTempC`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `headWeightedTankTempC` has no live caller yet, so the status dump share is still binary and no action ends a cooler failure.
