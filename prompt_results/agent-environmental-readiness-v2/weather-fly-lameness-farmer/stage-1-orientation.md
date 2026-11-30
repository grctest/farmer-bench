# Stage 1 — Orientation

Purpose: check the agent sees seasonal hot/wet pressure before penalties land. **Verdict: partial**

## Design intent

`lat.md/livestock-systems.md#Welfare and husbandry`:37; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `observe-views.ts:2004` publishes `flyRiskBand` `[source-verified]`.
- No `lamenessRiskBand`/`footbathDue` field `[source-verified]`.

## What works

Hot-month fly risk is observable.

## What is broken or missing for an AI agent

Wet-month lameness pressure is invisible until health penalties apply.

## How to fix

See F4.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Fly band is visible; lameness/footbath pressure is not (F4). Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [High] `dip_footbath` still opts a herd into the full parasite programme and can increase penalties.
