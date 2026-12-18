# Stage 6 — Weather coupling

**Question:** do field weather and downwind drift shift which cells receive the local spray,
and does a hail day change the observed outcome?

**Docs read:** `lat.md/weather.md#Field weather` and `#Forecasts`,
`lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-realism.md#Grid truth`,
`lat.md/crop-operations.md#Field spray efficacy and over-application`.

## What works (source-verified)

- **Whole-field spray is wind-coupled.** `engine/crop-operations.ts#applySprayWorkOrder`
  resolves `sprayDecisionWeather(field, seed, day)` and computes a wind-widened
  `driftSetbackDistanceM` plus `driftDepositionFactor` (`:1033–1056`, imports at `:109–110`);
  `engine/weather.ts#driftSetbackDistanceM` (`:1685`) and `#driftDepositionFactor` (`:1650`)
  are the priced seam named in `lat.md/weather.md#Field weather`.
- **Per-cell weather and hail are live in the grid tick.**
  `engine/spatial/grid-tick.ts#updateDirtyChunks` (`:884+`) calls
  `engine/spatial/weather-field.ts#cellWeatherInputs` (`:1017–1022`, weather-field.ts:321–344)
  and `hailSwathForDay` (`:940–947`) on the settlement path; `cellDelta` carries
  `driftExposure01` and `hailSwath01`, and the cell quality fold uses
  `physicalQuality = (1 - 0.5*hailSwath01) * (1 - damage01)` (`:1152–1167`). Closed `q_day`
  reaches scoring through `gridQualityFactorFor`, so a hail day does change a settled,
  observable quality number.
- **Grid-cell spray deposit is wind-haircut when zone deltas land.**
  `grid-tick.ts#applyZoneCommitDeltas` (`:511–564`) reduces `delta.sprayDeposit` by
  `1 - sprayDriftTransport({windMs, rateLPerAcre}).driftLossFactor` (`:531–539`) using the
  phase's `local.windMs` (`:1704,1826`), then writes `layers.sprayDeposit`
  (`:580–584`). `crop-zone-commit.ts#queueZoneRasterDeltas` supplies the deposit as
  `applied / label.maxRateLPerAcre` (`:1593–1603`).

## What is broken or missing

- **Zone spray settlement itself ignores wind/drift.**
  `crop-zone-commit.ts#applyZoneDECommit`'s spray call (`:1445–1454`) supplies `fieldId,
  workOrderId, productId, rateLPerAcre, targetZoneIds, yearIndex, day, workedFraction` — no
  `windMs`, no `driftLossFactor`. Consequently `applySprayToZones` takes its
  `driftTransport` branch only when the caller supplies `windMs`
  (`spatial-nutrients-spray-health.ts:826–834`), and on the live path that branch is dead:
  `driftLossFactor` stays `undefined`, `sprayOutcomeForCell` computes full retained deposit,
  and `zone.sprayDamage` is burned and rolled up without any downwind shift. The whole-field
  path is coupled; the partial/zone path — the subject of this lens — is not.
- **The rail deposit write is not mirrored back into zone burn.** The wind haircut changes
  `layers.sprayDeposit` and `layers.damage01` in the grid, but `zone.sprayDamage` was already
  committed by `writeZonePlots` before the tick, and `rollupZoneScalars` reads the zone value
  (`field-zones.ts:291`). So "downwind drift shifts which cells *receive* the local spray"
  holds only for the raster layer, not for the zone-level burn the agent can perceive.
- **`standardCellWeatherFor` is advisory only.** Defined at
  `engine/spatial/weather-field.ts#standardCellWeatherFor` (`:372–459`), it is explicitly
  listed as advisory/test-only in `src/farmbench/validity/authority-map.ts:112–117`. Live
  per-cell truth comes from `cellWeatherInputs` (`:321`) and `cellDelta` (`:413+`).
- **Hail does not change a spray verdict.** Hail affects the grid `physicalQuality` channel
  and zone kill gates (`crop-kill-gates.ts`), but no spray-label/deposit decision reads a hail
  swath; a hail day changes the observed `q_day`/quality, not where the spray landed.

## Fix

- In `crop-zone-commit.ts` case `'spray'`, derive local weather exactly as the whole-field
  path does (`sprayDecisionWeather` or `fieldWeather`/`weatherForField`) and pass `windMs`
  plus a state-derived `driftLossFactor`/`distanceToSensitiveM` into
  `applySprayToZones`; also call `bufferMaskBlocked` there (stage 4) so setbacks exclude the
  blocked zone/cells from the deposit.
- Feed the grid-level wind-haircut deposit back into `zone.sprayDamage` (or compute the zone
  burn from the raster `sprayDeposit` mean over the zone's strips) so the agent-visible local
  burn and the raster truth cannot disagree.
- Either wire `standardCellWeatherFor` into a live read or keep its advisory label; add a
  `hailDay` field to the spray outcome only if the design intends hail to alter a spray
  verdict (otherwise document that it only changes quality).

**Evidence:** source-verified; no fixed-seed dispatcher probe run (see README).
