# 17 - Humidity-leaf-wetness-disease farmer

Audit of the wetness-driven disease lens: do humidity and rain accumulate
real leaf-wetness hours, convert to infection pressure, and change crop
quality and yield through the public tool surface?

## Verdict

**Partially functional.**

Verdict after enhancement pass: Partially functional -> Partially functional
(unchanged). Enhancement pass counts: 6 confirmed, 1 corrected, 0 invalidated,
0 new. Runtime not re-probed.

- **Technical result:** Humidity is a real, non-neutral seeded value
  (`src/farmbench/engine/weather.ts:467-498`, neutral fallback `:94`).
  Leaf-wetness hours are derived from rain, dew and humidity
  (`src/farmbench/engine/pests.ts:777-802`), and infection pressure converts
  wetness plus degree-days and inoculum into a 0-1 pressure
  (`pests.ts:869-902`). The pressure reaches settlement: `cropWeatherStress`
  computes it (`src/farmbench/engine/crop-zones.ts:1617-1658`) and agronomy
  folds it into profile selection and a disease factor
  (`src/farmbench/engine/agronomy.ts:1603-1674`). Advisory and alert surfaces
  publish wetness and the economic threshold
  (`src/farmbench/tools/registry/field-work-advisory.ts:145-271`,
  `src/farmbench/engine/observe-alerts.ts:1879-1944`).
- **Economic result:** Not probed at runtime. The chain is real but the wetness
  model under-counts rain-plus-dew, and several disease readers bypass the
  single profile authority, so the realized profit reward for wetness-aware
  scouting is unverified.

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-humidity-signal.md](stage-02-humidity-signal.md)
- [stage-03-leaf-wetness.md](stage-03-leaf-wetness.md)
- [stage-04-infection-pressure.md](stage-04-infection-pressure.md)
- [stage-05-decision.md](stage-05-decision.md)
- [stage-06-greenhouse-parallel.md](stage-06-greenhouse-parallel.md)
- [stage-07-profit.md](stage-07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

seed 1 (prompt example), current ruleset, "standard diversified farm", 365
days. Runtime **not re-probed**; all claims source-verified with grep/read.
