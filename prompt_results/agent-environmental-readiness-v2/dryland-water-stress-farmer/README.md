# Prompt: The dryland-water-stress farmer

Audit of `prompts/environmental-prompts/11-dryland-water-stress-farmer.md` against the current source tree (2026-12-28). This pass re-derives findings from source **and** runs fixed-seed probes (seed 1) through the real tool handlers and the real tick systems.

## Verdict

**Ready (remediation implemented 2026-12-30).** The dryland water-stress lens is now live on the default zoned field:

- `qualityForZone` applies the stage-weighted ET-deficit Ky channel (`etWaterQualityFactor` → `etDeficitYieldFactor`) to the zone stands that actually grow, and persists `etDeficitFactor` / `waterStressKyStage` per zone (`src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-zones.ts`).
- The ET-deficit curve is no longer asymmetric: `settleFieldWeatherAndSoil` applies the crop coefficient to the soil ET demand (`fieldCropCoefficientForEt`), and the undocumented 0.85 irrigated demand discount was removed.
- `get_field_status`, `get_observation`, and `get_zone_detail` publish per-zone `etDeficitFactor`, `waterStressKy`, `waterStressKyStage`; `get_field_microclimate` publishes `et0Mm`/`solarMj`/`relativeHumidityPct`; `get_climate` resolves a real regime on day 1 and publishes the drought event outlook and severe-drought band.
- `crop:water_stress` alerts fire for zoned stands, mark the live Ky settlement path (`advisoryOnly: false`), and point at `get_field_status`.
- `get_field_status.fieldWaterBudget` and `get_water_status` resolve the same lazily created home-yard right/well that `irrigate_field` uses (`rightSource: 'default'`), ending the read/write mismatch.
- The published `dryland-water-stress-farmer` counterfactual is now a water transform (`soil.waterMm` field capacity vs wilting point + stage-weighted Ky yield, N/P/K held fixed), not a soil-fertility proxy.
- `WATER_STRESS_KY` maps corn emergence/mature explicitly; `get_field_harvest_outlook` publishes the elevator moisture gate; partial seed populations are accepted.

The committed `docs/reference/scripted-year-baseline.json` still contains the pre-remediation lens hashes/delta (shared with the soil lenses); by operator directive the golden/reference artifact was not regenerated here — run `bun run reference:year` to refresh it. This is a recorded intentional value change, not a gap in the lens.

## Evidence summary

> Pre-remediation audit evidence (2026-12-28). The current, remediated state and targeted test evidence are recorded in the Verdict above and in [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

| Check | Result | Class |
|---|---|---|
| `WATER_STRESS_KY` / `etDeficitYieldFactor` pure table + stage mapping | present; Ky varies by stage (`corn`: 0.4/1.5/0.8) | source-verified |
| ET-deficit factor applied to a **zoned** (default) stand | **no** — `waterQuality === 1` for 100+ dry days; yield unaffected | runtime-probed |
| ET-deficit factor applied to an **unzoned** stand | yes — water quality fell to 0; yield 16.28 bu/ac vs 54.3 bu/ac ceiling | runtime-probed |
| Soil water balance updates each day | yes — waterMm oscillates 80→129→80 over rain/dry events | runtime-probed |
| Stage-weighted Ky in default run | bypassed | runtime-probed + source-verified |
| Rainfed isolation | field is *not* fully protected: `home_yard` lazily creates a 25 ML/yr right + 0.42 mm/day well; readout reports 0 | runtime-probed + source-verified |
| Harvest settlement receives the water factor | yes on the unzoned path (harvestReport `cumulativeDailyQuality` 0.334, `harvestedYieldPerAcre` 16.28); no on the zoned path | runtime-probed |
| Profit counterfactual for this lens | soil-fertility proxy, identical hashes to 10 other lenses | artifact + source-verified |
| Full 365-day public-surface season | never reached a harvest in the scripted baseline (0 crop lots, seeds 1–3); seed-1 F-001 corn died of frost day 247 | artifact + runtime-probed |

100% of the prompt's cited anchors resolve, and every cited symbol has occurrences beyond its declaration; the failure is integration, not missing symbols.

## Report contents

- [verification.md](verification.md) — anchors, probes, artifacts, reproducible commands
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes
- [01-orientation.md](01-orientation.md)
- [02-water-balance.md](02-water-balance.md)
- [03-deficit-formation.md](03-deficit-formation.md)
- [04-stage-weighted-ky.md](04-stage-weighted-ky.md)
- [05-rainfed-isolation.md](05-rainfed-isolation.md)
- [06-harvest-settlement.md](06-harvest-settlement.md)
- [07-profit.md](07-profit.md)

## Method

- `source-verified`: read `lat.md/crops.md`, `weather.md`, `land-water.md`, `tool-domains.md`, `tool-catalog.md` and the relevant `src/farmbench` modules.
- `runtime-probed`: seed 1 probes driving `createRun({seed:'1'})`, `createSession`, `invokeTool` (real tool handlers) and `endPhase` (the 16 production tick systems). `gridRef` is stripped from the opening field for the season-length loops only — the 1 m raster costs ~5.6 s/tick; grid-on ticks were timed separately. Where relevant, a whole-field variant strips the field's `zones` so the field-level branch executes, and a synthetic control resets `soil.waterMm` to field capacity each morning.
- `artifact`: `docs/reference/scripted-year-baseline.json` (scripted-year attempts + lens counterfactual hashes).
- Never invoked a live model provider; all runs used the deterministic seed `1`.
