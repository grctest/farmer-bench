# Stage 3 - Forage restriction

## What works (source-verified)

- `forageIndex` takes an optional `smokeIndex` and `droughtSeverity` and
  multiplies by `smokeForageFactor` and `droughtDesiccationFactor`
  (`src/farmbench/engine/apiary-quality.ts` lines 449-499).
- The colony tick resolves the smoke index from the cached work window or an
  active wildfire event and passes it with drought severity into `forageIndex`
  (`src/farmbench/engine/bees.ts` lines 1111-1126, 1281-1289); the result is
  applied to nectar accumulation in `updateColony` (lines 418-423).
- Pollination-contract settlement also uses `forageIndex` with smoke and
  drought (`bees.ts` lines 1766-1775), so contract pay reacts to smoke.
- The main observation apiary projection passes the weather smoke index
  (`src/farmbench/engine/observe-views.ts` lines 4429-4442).

## Gaps for an agent

- **In-field pollination ignores smoke and drought.**
  `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  (lines 8-28) feeds only `forageWeatherFactor` (temperature/rain/wind) into
  `pollinationFactor`; its callers pass no smoke or drought
  (`agronomy.ts` lines 1401-1412; `crop-completion-harvest.ts` lines 230-245).
  Worse, the agronomy caller passes `precipMm: drought ? 0 : localWeather.precipMm`
  (`agronomy.ts` line 1410), so a drought removes the rain penalty and can
  *raise* the pollination factor. The contract path and the field path disagree
  about the same bees.
- **`manage_bees action=forage` ignores drought.** It calls `forageIndex` with
  weather and smoke only (`registry-livestock-bees-actions.ts` lines 1600-1609).
- **The smoke index input is not in the published schema.** The handler reads
  `input['smokeIndex']` (`registry-livestock-bees-actions.ts` lines 1600-1604)
  but the generated fallback keys for `manage_bees` do not include it
  (`src/farmbench/tools/input-schema-fallbacks.json`), and fallback schemas are
  closed with `additionalProperties: false`
  (`src/farmbench/tools/registry.ts` lines 435-457). Only the work-window seam
  is therefore actually usable as a source.
- `get_apiary_quality` reports a forage index computed without smoke
  (`foundation.ts` lines 831-838), so the tool readout disagrees with the tick.
- The forage-dearth counter reacts to drought and bloom but not to smoke
  (`bees.ts` lines 1273-1280), so a smoke-reduced day is not treated as dearth.

## Verdict

**Functional for colony nectar and contract pay; broken for in-field
pollination and for the readouts.** Smoke really reduces bee flight in the
colony loop, but the pollination service the bees provide to crops never sees
it.
