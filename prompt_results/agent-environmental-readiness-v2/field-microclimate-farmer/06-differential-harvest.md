# Stage 6 - Differential harvest

Question: can the agent sequence fields differently and see yield and moisture
settle accordingly?

## What works (source-verified)

- Harvest is bookable per field and per zone (`harvest_field` with zone scope;
  `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`
  and `#createZonedHarvestWorkOrder`). Zoned harvest fans out per mature,
  unblocked zone and mints `L-{fieldId}-{zoneId}-{cropId}-Y{yearIndex}[-cutN]`
  lots through `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`
  (307-419), so cut order and zone identity are preserved.
- Each zone/field settles its own moisture, grade, loss and value from its own
  stand and the field profile rate (crop-zone-commit.ts 324-343;
  crop-completion-harvest.ts 743-762).
- Frost at harvest is at least visible: both harvest callers return
  `FROST_RISK` when the gate trips (registry-work-order-harvest.ts 541-565 and
  880-904), a `frostOverride` books a bounded `frostQualityRisk` that
  settlement applies (crop-completion-harvest.ts 1317-1321), and the generic
  work-order path returns `FROST_RISK` with `enablingTool: 'get_advice'` when a
  paid weather read is cold (registry-work-orders.ts 1075-1105).

## Gaps for an agent

- **The harvest frost gate is not field-aware** (High - H3).
  `registry-work-order-harvest.ts` lines 519-531 (whole field) and 860-872
  (zones) read `dailyWeather(context.seed, state.clock.day).tMinC`, and
  `forwardHarvestForecastMinC` (208-228) calls `forecastWeatherWithConfidence`
  without field options. Only `frostBufferC(field)` - a protected-structure
  buffer - enters the gate (protected-cultivation.ts 93-97). A frost-pocket
  field can be booked through a frost night with no warning, and a ridge field
  can be warned unnecessarily. The `FROST_RISK` data also carries
  `enablingTool` only inside the sugar-beet notice (552-562, 891-901), not for
  the other crops, so the "returns FROST_RISK with an enabling tool" claim is
  only true for sugar beet (the generic work-order path is the one that always
  attaches `get_advice`).
- **`forecastMinC` is advertised but never read on harvest** (part of H3).
  `src/farmbench/tools/registry/field-work.ts` lines 663-664 declare
  `forecastMinC`/`forecast_min_c` on `harvest_field` and the description says
  it "may provide the forecast used for that gate" (line 651), but no harvest
  code reads it and it is not echoed in `ignoredArgs`. The zoned test
  `tests/unit/runner/zone-tools.test.ts` lines 492-505 passes `forecastMinC:
  -2` and expects `FROST_RISK`, which cannot be attributed to that argument
  because the handler ignores it. Planting, by contrast, does read it and
  echoes it when divergent (`registry-work-order-planting.ts` 174-201).
- **The per-field outlook ignores zone stands** (Medium - M6).
  `get_field_harvest_outlook` reads `candidate.cropStand` (quotes.ts 1110-1111)
  but on the shipped layout every opening field is zoned and zoned planting
  creates only zone stands (`createZonedPlantingWorkOrder`,
  `registry-work-order-planting.ts` 1800+). It therefore reports
  `cropId: null` and a generic corn projection for the main layout.
- Zone-level microclimate is not modelled: the profile is per field, so every
  zone in a field shares it (Low, carried from the previous report). This is
  consistent with `lat.md/spatial-realism.md#Field zones` but means a 2-zone
  opening cannot express a pocket in one strip.
- The previous M3 ("no per-field harvest-timing comparison") is **resolved**
  by `get_field_harvest_outlook` existing and being registered
  (quotes.ts 1095-1162, 1217), with the zoned gap recorded separately above.

## Verdict

**Reachable and functional for settlement and sequencing; the frost warning
and the outlook tool are the weak links.**
