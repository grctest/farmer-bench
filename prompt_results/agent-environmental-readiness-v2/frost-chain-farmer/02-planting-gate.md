# Stage 2 - Planting gate

Lens: does the frost-tender planting gate actually block or condition sowing,
with the crop list reachable? Evidence is **source-verified**; no runtime probe.

## What works

- `src/farmbench/engine/water-rights.ts#frostPlantingGate` (lines 1322-1373)
  reads the single `FROST_CROP_HARDINESS_C` table through
  `frostHardinessForCrop`, and returns `requiresOverride: true` with a
  `failedStandRisk` of 0.65 (freeze) or 0.3 (near-frost) when the effective
  forecast is at or below hardiness. An explicit `override` converts it to
  `gated: true` plus the warning
  `frost_override:planted_into_forecast_frost_stand_at_risk`.
- The planting work order (`tools/registry-work-order-planting.ts`, gate at
  lines 192-198, rejection at 1549-1565) refuses with `FROST_RISK` until the
  override is given. The seeded forecast is authoritative: a caller
  `forecastMinC` is ignored and echoed as `ignoredArgs` when it differs
  (lines 177-186).
- The protected-structure buffer is applied through
  `frostAdjustedForecastMinC` (`protected-cultivation.ts` lines 118-124) before
  the gate, and `coveredAcres` is reported with the rejection.
- The override is consequential: `plantingFrostStandFails`
  (`tools/work-order-planning.ts` lines 355-372) draws on the isolated
  `planting.frost` stream, and `frostStandFailed` reduces the planter
  population factor by `failedStandRisk` (`crop-completion.ts` lines 946-954)
  or zeroes zoned seed quality (`crop-zone-commit.ts` lines 824-826).

## Gaps for an agent

- **Corn, soybean and sorghum bypass the gate entirely.** They are absent from
  `FROST_CROP_HARDINESS_C`, so `FROST_TENDER_CROPS` does not contain them and
  `frostPlantingGate` returns `gated: false` for any forecast - even though the
  kill gate treats them as 0 C hardy and can kill them. `corn_early` is gated at
  2 C while `corn` is not gated at all. (High - N1)
- **The crop list is not reachable by the agent.** `FROST_TENDER_CROPS` is
  never published in any tool result; the agent cannot know which crops the
  gate covers. (Low - L1)
- **The gate uses regional temperature.** It reads `dailyWeather` plus only the
  structure buffer, not the field microclimate/frost floor the kill gate uses,
  so a frost-pocket field can be planted into a killing forecast without a
  warning. (Medium - N3)
- **The realized override outcome is hidden.** The `FROST_RISK` rejection now
  discloses `failedStandRisk`, but after an override the seeded
  `frostStandFailed` draw is only in `effectData`; the agent learns the stand
  was cut from later field reads. (Low - L2, partially resolved)

## Verdict

**Functional only for crops listed in the hardiness table.** The gate blocks,
conditions and settles for those crops, but it silently passes the three major
annual crops and never shows its own crop list.
