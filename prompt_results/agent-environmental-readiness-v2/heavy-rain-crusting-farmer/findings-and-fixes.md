# Findings and fixes — heavy-rain crusting farmer

Severity-ranked. Each finding cites the exact file/symbol and a concrete fix.

## High

### F-1: The persona profit lens does not model crusting
`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-781` registers `heavy-rain-crusting-farmer` as a `fieldLens` over `compaction` + soil N with arms `['replanted', 'crusted']`. It never touches rain, crust loss or replant, so the scored NAV delta attributes soil fertility to the crust persona.

**Fix:** replace the entry with a crust-specific lens, e.g. a `pairedLens` over the crust path that (a) sets a post-planting `rainMmLast24h`/`stand.crustRain48hMm` heavy event on the bad arm, and (b) exercises a replant on the good arm. Do not reuse `fieldLens(FERTILE, DEPLETED)`.

### F-2: The paired rain-crusting lens patches a field the crust path never reads
`crustingRainFieldTransform` writes `rainMmLast48h` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:498`), but `cropWeatherStress` derives crust accumulation from `field.rainMmLast24h` or `stand.crustRain48hMm` (`src/farmbench/engine/crop-zones.ts:1573-1578`).

**Fix:** in `crustingRainFieldTransform`, patch `rainMmLast24h` (and optionally `cropStand.crustRain48hMm`) instead of `rainMmLast48h`; or make `cropWeatherStress` prefer the larger of `rainMmLast24h` and `rainMmLast48h`. Add a unit test asserting the lens arm changes `crustLossFraction`.

## Medium

### F-3: Rain accumulators are night-stale while crust telemetry is tick-fresh
`rainMmLast24h`/`rainMmLast48h` are written only on the night tick (`src/farmbench/engine/agronomy.ts:1508-1510` via `nextFieldRainAccumulator`, `src/farmbench/engine/weather.ts:107-121`), but `stand.crustRain48hMm` updates every agronomy tick (`src/farmbench/engine/crop-zones.ts:1573-1584`). `get_field_status` (`src/farmbench/tools/registry/observability.ts:617-620`) can therefore disagree with `get_replant_advice` (`:2717-2748`) during the day.

**Fix:** publish the stand-derived `crustRain48hMm` alongside the field accumulators in `get_field_status`, and label `rainMmLast48h` as `asOf: 'night'`. Alternatively update the accumulators on every tick, not only at night.

### F-4: Replant economics use hardcoded stand heuristics
`src/farmbench/tools/registry-work-order-planting.ts:785-793` passes `survivingStandFraction: 0.1`, `replantYieldFraction: 0.75`, `populationFactor: 1` to `replantEconomics`, ignoring the actual `emergedPlantsPerAcre`/`targetPlantsPerAcre` and remaining GDD already computed nearby.

**Fix:** derive `survivingStandFraction` from `emergedPlantsPerAcre / targetPlantsPerAcre` and use `remainingSeasonGddForDay(state.clock.day)` (already imported) for feasibility; keep `replantYieldFraction` catalog-derived rather than a literal.

### F-5: Crust loss may be double-priced through quality and population
`crustEmergenceFactor` folds stand loss into `physicalQuality` (`src/farmbench/engine/agronomy.ts:1768-1771`) while the reduced `emergedPlantsPerAcre` also drives `populationYieldFactor` (`src/farmbench/engine/timing-curves.ts:810-832`). The same loss can enter yield twice with no reconciliation guard.

**Fix:** pick one settlement channel. Either keep `crustEmergenceFactor` out of `physicalQuality` and let population drive yield, or keep the quality factor and do not feed crust-reduced population into `populationYieldFactor`. Add a test that a single crust event moves yield by the intended one-factor amount.

## Low

### F-6: `crustingStandFactor` hardcodes loam
`src/farmbench/engine/timing-curves.ts:233-245` calls `crustingEmergenceLossFraction(rainMmSincePlanting, 'loam')` regardless of field texture. The alias is advisory, but a caller gets a loam curve on clay.

**Fix:** add a `soilTexture` parameter (defaulting to `'loam'` for compatibility) or remove the alias and migrate callers to `crustingEmergenceLossFraction`.

### F-7: Crust loss stops once the stand leaves pre-emergence
`preEmergence` is `stage === 'planted' || 'emergence'` (`src/farmbench/engine/crop-zones.ts:1579-1581`). A crust that persists after emergence costs nothing.

**Fix:** if post-emergence crust damage is intended, extend the gate to a bounded post-emergence window; otherwise document at the tool surface that crust loss is emergence-only.
