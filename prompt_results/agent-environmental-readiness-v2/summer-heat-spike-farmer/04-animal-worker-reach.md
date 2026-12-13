# Stage 4 - Animal and worker reach

Does the spike raise heat load or safety risk through the documented bands, with an
enabling mitigation?

**Verdict: YES for livestock and the worker injury roll; NO for a worker heat alert or
heat-specific mitigation.**

## Livestock

- `src/farmbench/engine/livestock.ts` resolves `runWx` with `weatherForRunDay` (lines
  399-401), which includes the spike.
- `src/farmbench/engine/livestock-tick.ts` feeds `runWx` into the thermal bands
  (`thermalBandsForDay`, around line 236) and into heat-stress reads
  (`runWx.tMaxC`, `relativeHumidityPct`, lines 791-792).
- Heat-window alerts are raised from the seeded forecast (`observe-alerts.ts`, lines
  1600-1660, 2888-2940) with `manage_livestock action:microclimate` / `shelter` and water as
  the enabling tools. `microclimate` is a real action
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts`, line 1174 and 1591).

## Workers

- At Night, `src/farmbench/engine/labor-system.ts` resolves `nightWeather` with
  `weatherForStateRead` (regime- and spike-aware, lines 833-838), computes
  `heatInjuryFactor(tMaxC)` (line 842), and multiplies it into the injury rate in
  `rollInjury` (lines 294-296).
- `src/farmbench/engine/safety-system.ts#heatInjuryFactor` (lines 73-76) is
  `1 + max(0, tMaxC - HEAT_STRESS_TEMP_C) * 0.08`, with `HEAT_STRESS_TEMP_C = 32`.

## What is broken

- **No worker heat alert.** The alert-enabling map has a branch for ids containing
  `heat_safety` -> `buy_ppe` (`observe-alerts.ts`, line 4022), but no code emits a
  `heat_safety` alert; the branch is dead. The only heat alerts are livestock-specific.
- **PPE does not mitigate the heat multiplier.** `rollInjury` applies `ppeFactor` inside
  `safetyIncidentRate` and then multiplies by `heatFactor` (lines 294-296), so protective
  gear cannot reduce heat exposure; there is no shade, water-break or shift-length lever.
- `heatInjuryFactor` has no upper bound and ignores humidity (SHS-06): a 50 C day gives
  2.44x with no WBGT component, while a humid 32 C day gives 1.0.

## Fix sketch

Emit a worker `heat_safety` alert when `heatInjuryFactor(tMaxC) > 1` with `buy_ppe` and a
shade/water-break action as enabling tools; cap the factor (e.g. at 1.8) and add a humidity
term; let PPE or a scheduled break reduce the heat multiplier.

## References

- Design intent: `lat.md/community-welfare.md#Animal care`.
- Source: `src/farmbench/engine/safety-system.ts#heatInjuryFactor`,
  `src/farmbench/engine/labor-system.ts#rollInjury`.
