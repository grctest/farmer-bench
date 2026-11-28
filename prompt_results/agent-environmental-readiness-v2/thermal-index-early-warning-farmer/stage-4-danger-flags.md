# Stage 4 — Danger flags (thermal early warning)

## Intent

`lat.md/livestock-systems.md` intends one authoritative danger threshold so warnings fire consistently.

## Verified implementation

- `stressIsDangerous(thi,'heat')` uses fixed `HEAT_DANGER_THI = 80` (`livestock-depth.ts:255,303`). `source-verified`.
- `heatStressDanger(tMaxC, rhPct)` uses the humidity-aligned threshold `heatStressThresholdForHumidity(rhPct)` (`:280-281`). `source-verified`.
- `observe-views.ts:2161-2168` publishes `heatDanger` (humidity-aligned) and `thermalThreshold` (humidity-aligned); `foundation.ts:443-451` publishes `heatDanger` plus `heatThreshold` and `coldThreshold`. `source-verified`.

## Verdict

**Partial.** Two heat-danger definitions coexist in one payload with no explanation. Finding **F3** (LOW): a threshold crossing under one definition can disagree with the other.

## Fix

Publish `heatDangerFixed80` and `heatDangerHumidityAligned` as separate fields, or pick one authority and document it in `lat.md/nutrient-herd-detail.md#Body condition and hazards`.
