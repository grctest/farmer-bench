# Stage 2 — Fly pressure

Purpose: verify hot-month fly-strike penalties are genuine and coherent. **Verdict: broken**

## Design intent

`lat.md/livestock-systems.md#Welfare and husbandry`:37; fly-strike intent documented there.

## Source verification

- `livestock-husbandry.ts:384-443` programme vs `sheepFlySeason` branches `[source-verified]`.
- `livestock-husbandry.ts:806-820` strike bands `[source-verified]`.

## What works

Strike penalties are real state mutations when the programme branch runs.

## What is broken or missing for an AI agent

A footbath mitigation can increase penalties; unmanaged non-sheep herds are spared.

## How to fix

See F1 and F2.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Broken** against current source: Footbath opts into the full programme (F1); unmanaged strike is sheep-only (F2). Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [High] `dip_footbath` still opts a herd into the full parasite programme and can increase penalties.
