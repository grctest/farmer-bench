# Stage 2 — Heat response

**Question (prompt §3.2):** Does a live daily maximum above 32 °C raise
`heatInjuryFactor` and feed `safetyIncidentRate`?

## The hazard maths

- `HEAT_STRESS_TEMP_C = 32` and
  `heatInjuryFactor(tMaxC) = 1 + max(0, tMaxC - 32) × 0.08`
  ([safety-system.ts:70](../../../src/farmbench/engine/safety-system.ts#L70),
  [safety-system.ts:73](../../../src/farmbench/engine/safety-system.ts#L73)).
- `safetyIncidentRate(certified, baseRate, fatigue, ppeFactor)` is
  `baseRate × certifiedRateMultiplier(certified) × (1 + fatigue/100) × clamp(ppeFactor, 0.2, 1)`
  ([safety-system.ts:7](../../../src/farmbench/engine/safety-system.ts#L7)).
  The heat factor is applied by its settlement caller, not inside the helper
  (see `rollInjury` below).
- The Night labour pass reads the live, regime-aware weather through
  `weatherForStateRead` and passes `heatInjuryFactor(nightWeather.tMaxC)` into
  `rollInjury`
  ([labor-system.ts:855](../../../src/farmbench/engine/labor-system.ts#L855)–864).
- Docs: [weather.md](../../../lat.md/weather.md#daily-weather) and
  [environmental-systems.md](../../../lat.md/environmental-systems.md#worker-safety).

## What the probe showed (seed "1")

Probe: `probes/probe-orientation-heat.seed1.ts` → `.out`, `stage2`.

- 365-day scan on the regime-aware read: **25 days above 32 °C**, hottest 41 °C
  (day 143, heat factor 1.72), day 150 = 40.5 °C, day 151 = 39.6 °C, day 96 = 38.4 °C.
- Pure heat table: 20/31.9/32 °C → 1.0; 33 → 1.08; 36 → 1.32; 38.4 → 1.512;
  41 → 1.72. `safetyIncidentRate` tracks it linearly
  (e.g. uncertified, base 0.0002, PPE 0.35: 0.00007 at ≤32 °C → 0.0001204 at 41 °C).
- The settlement roll uses the same live temperature source, so a hot day does
  multiply the incident rate.

## What is broken / risky

1. **`get_worker_exposure` under-reports heat.** It reads the raw
   `dailyWeather(seed, state.clock.day).tMaxC`
   ([labor.ts:2172](../../../src/farmbench/tools/registry/labor.ts#L2172)) instead of
   the regime-aware `weatherForStateRead` that settlement uses. On seed 1 day 96:
   raw 27.9 °C (heat factor 1.0) vs regime-aware 38.4 °C (heat factor 1.512).
   The probe records the same discrepancy:
   `getSafetyStatusHeatFactor: 1.512` vs `getWorkerExposureHeatFactor: 1`.
   An agent planning a hot-week shift from the exposure readout sees a cool-day
   hazard factor on a 38 °C day.
2. **Heat only applies at ≥ 8 worked hours.** `rollInjury` returns before the
   incident branch when `hoursWorked < 8`
   ([labor-system.ts:285](../../../src/farmbench/engine/labor-system.ts#L285)); a
   6–7.99 h hot-day shift gets no heat hazard at all (only the ergonomic branch).
3. **Heat is not part of the strain branch.** `ergonomicInjuryRate` has no
   temperature input, so a 12-hour 41 °C shift has the same strain hazard as a
   12-hour 15 °C shift.
4. The `get_safety_status` readout's heat factor is correct (it uses
   `weatherForRunDay`), so the two observe tools can disagree with each other on
   the same day.

## Fixes

- Replace `dailyWeather(seed, state.clock.day)` in `get_worker_exposure`
  (`tools/registry/labor.ts`, order 49.85) with
  `weatherForStateRead({ seed, climate: state.climate, yearIndex: state.clock.yearIndex, day: state.clock.day })`.
- Optionally pass `heatInjuryFactor` into `ergonomicInjuryRate` (or multiply the
  strain rate by a heat multiplier in `rollInjury`) so a long hot shift raises both
  branches.
- Consider applying the heat multiplier to any shift ≥ 6 h, not only ≥ 8 h.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Probe: `probes/probe-orientation-heat.seed1.ts` (exit 0)
- Outcome: heat factor is live and feeds the incident rate; one observe path
  disagrees with settlement (Medium finding F3)

