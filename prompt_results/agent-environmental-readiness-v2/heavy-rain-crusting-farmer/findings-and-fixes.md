# Findings and fixes — heavy-rain crusting farmer

Severity-ranked; every fix is prose, none applied. **[S]** source-verified, **[R]** runtime-probed. Scope excludes fertility, irrigation, pest, marketing, and succession except where crust/replant changes them.

## F1 — High **[S]** Field-level `plant` blocks the crust-thinned stand that engine settlement accepts

**Locations**: `src/farmbench/tools/registry-work-order-planting.ts:596-603` (`failedStand = stage === 'failed'`; otherwise `FIELD_OCCUPIED`) vs `src/farmbench/engine/crop-completion.ts:711-712` (allows `replantRecommended === true`). Crusting sets `replantRecommended` via `crop-zones.ts#cropWeatherStress:1463-1472` but does not mark the stand `failed` (`agronomy.ts:1417-1427`, `crop-zones.ts:575-590` own the failed stage).

An agent using the field-scope public `plant` tool cannot execute the replant the alert tells it to attempt; only the zone-scope path (`registry-work-order-planting.ts:1358,1525`) reaches settlement, and that path lacks the failed/recommended precondition entirely.

**Fix**: in the field-level guard, treat `field.cropStand?.replantRecommended === true` as replantable:

```
const failedStand =
  field.cropStand?.stage === 'failed' ||
  field.cropStand?.replantRecommended === true;
```

Keep `REPLANT_REQUIRED` economics for both cases; add the same precondition to the zone-level path so a healthy stand cannot be overwritten. Add a tool test that replants a crust-thinned stand with `replant: true` and asserts a work order is created and second seed charged.

## F2 — High **[S][R]** `get_replant_advice` uses the wrong calendar basis for the trigger

**Locations**: `src/farmbench/tools/registry/observability.ts:2450-2454` passes `stand.plantingDay` raw to `replantTriggered`; `src/farmbench/engine/crop-zones.ts:1467-1471` converts with `janDayOfYearFromRunDay`; `src/farmbench/core/calendar.ts#janDayOfYearFromRunDay` (lines 225-237).

Runtime probe: run day 1 → Jan DOY 60, day 100 → 159, day 151 → 210 (≈+59 offset). The tool can report a replant trigger roughly two months too early relative to published deadlines (corn 145, soybean 161). It prefers the engine's persisted `stand.replantRecommended` when present (line 2482), so the defect appears in the early window before settlement.

**Fix**: call `janDayOfYearFromRunDay(plantingDay)` in `get_replant_advice` before `replantTriggered`, matching `cropWeatherStress`. Add a test where run-day planting maps across a trigger deadline.

## F3 — Medium **[S]** Morning rain accumulators lag one phase

**Location**: `src/farmbench/engine/agronomy.ts:1060-1062` spreads `nextFieldRainAccumulator` only when `completedClock.phase === 'night'`; `observe-views.ts:1834-1835` and `tools/registry/observability.ts:580-583` publish those stored values. `cropWeatherStress` compensates by adding `dayRainMm` itself (line 1433-1438), but `get_replant_advice` reads `field.rainMmLast48h` (line 2457), which is therefore stale in the morning.

**Fix**: publish a derived `crustRain48hMm` from the same `cropWeatherStress` window on the observation, or advance accumulators every phase. Keep all sources on one derivation.

## F4 — Low **[S]** Legacy crust helper hard-codes loam; fallback accumulator is ad-hoc

**Locations**: `timing-curves.ts#crustingStandFactor:238` passes `'loam'` unconditionally; `crop-zones.ts:1435-1437` uses `stand.crustRain48hMm * 0.875 + dayRainMm / 4` when `field.rainMmLast24h` is absent, unlike `weather.ts#nextFieldRainAccumulator`.

**Fix**: give `crustingStandFactor` an optional `soilTexture` parameter (default `'loam'`), and route the fallback through `nextFieldRainAccumulator`. No settlement value changes for the common post-night path.

## F5 — Low **[S]** Rolling-recovery ratio can exceed prior emerged plants near 100 % loss

**Location**: `src/farmbench/engine/crop-operations.ts:1652-1661` divides by `Math.max(0.01, 1 - oldLossPct/100)` without an upper clamp.

**Fix**: cap the recovered emerged population at the stand target. Numerical edge case; no runtime failure observed.

## What works (no fix)

Seeded rain events of crusting intensity exist (runtime probe: seed 1 days 45/135/151/178, max 46 mm); the calibrated 20-35 % loss curve is consumed by the engine; alerts with `enablingTool: 'get_replant_advice'` fire; trafficability genuinely blocks field work; emergence loss feeds yield via `crustEmergenceFactor`; replant economics charge a second seed. `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/spatial-realism.md`, `lat.md/land-water.md`, and `lat.md/tool-domains.md` accurately describe the intended mechanics, with the exceptions noted above.

## Audit limits

No full 365-day season, no live provider, and no profit delta were measured. No file outside `prompt_results/agent-environmental-readiness-v2/heavy-rain-crusting-farmer/` was written.
