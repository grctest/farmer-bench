# Stage 6 — Condition

Purpose: check unmanaged fly/lameness pressure drifts condition. **Verdict: working**

## Design intent

`lat.md/nutrient-herd-detail.md#Body condition and hazards`:47.

## Source verification

- `livestock-depth.ts:44` `bcsTrend` `[source-verified]`.
- `foundation.ts:342`, `animal-care.ts:776` publish it `[source-verified]` (prior finding fixed).

## What works

Condition drift is real and observable.

## What is broken or missing for an AI agent

None; the divergence is genuine.

## How to fix

None required.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Managed and unmanaged herds diverge in body condition. Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [High] `dip_footbath` still opts a herd into the full parasite programme and can increase penalties.
