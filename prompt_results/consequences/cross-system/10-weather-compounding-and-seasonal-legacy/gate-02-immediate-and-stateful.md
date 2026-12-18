# Gate 2 - Immediate and stateful

**Verdict: PASS.**

Evidence class: **source-verified**.

The first effect of every hazard is a persisted state mutation, never a
forecast text or a notice alone.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `arm_disaster_campaign`, `respond_to_incident`, `repair_tile`, `repair_burst_pipe`, `winterise_irrigation`, `manage_water_ops`, `harvest_field` | registry entries as in Gate 1 |
| Registration/availability predicate | phase + state predicate (`availableToolsForState`) | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | registry handlers call engine functions; no handler owns settlement arithmetic | `src/farmbench/tools/registry/*` |
| Engine mutation | see the mutation ledger below | **source-verified** |
| Scheduler/Night caller | agronomy tick runs `settleFieldWeatherAndSoil` per field per tick; Night-only branches for blowout and burst | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (1256), settlement call at 1354 |
| Persisted state | `FarmState.fields[]` (soil, drainage, cropStand, perennialBlock, weedSeedbank, deepCompaction), `state.events[]`, `extendedSystems.incidents`, `state.ledger` | `src/farmbench/engine/state/types.ts`, `state/field-state.ts` |
| Observation/alert | notices `TILE_BLOWOUT`, `BURST_PIPE`, `DRAINAGE_NIGHT`, `ROOT_FROST_EXPOSURE`, `HERD_ATTRITION`, incident handoff notices; observation alerts | `src/farmbench/engine/agronomy-field-weather.ts`; `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` |
| Recovery action | `repair_tile`, `repair_burst_pipe`, `respond_to_incident`, frost protection, replant | see Gate 7 |
| Buyer/disposal gate | damaged lots priced/refused through `market-sale-paths.ts#saleRefusalFor` | `src/farmbench/engine/market-sale-paths.ts` |
| Ledger/NAV settlement | burst repair once-key, tile repair, incident losses; NAV reads persisted fields | `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` (26) |
| Exact source symbol and evidence class | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (107) - **source-verified** | this session |

## Mutation ledger (first persisted effect)

| Trigger | First persisted mutation | Source |
|---|---|---|
| Rain / ET / regime | `field.soil.waterMm`, nutrient pools through `updateSoilWithFlux` | `src/farmbench/engine/soil.ts#updateSoilWithFlux` (521) called at `agronomy-field-weather.ts` 319-326 |
| Heat dome | `tMaxC` uplift in the resolved day (read), then `cropStand.qualityHistory`/`cumulativeQuality` and `floweringHotDays` | `src/farmbench/engine/weather.ts#activeHeatDomeUpliftC` (2014); `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (140) |
| Hail | `cropStand.qualityHistory` (physical quality), `cropStand.hailDamagePct` telemetry, possible `stage: 'failed'` | `src/farmbench/engine/agronomy.ts` 1769-1849; `src/farmbench/engine/yield.ts#hailDamageFactor` (435) |
| Flood | `cropStand.qualityHistory` (physical x0.7, water x0.5 per tick), possible drown-out | `src/farmbench/engine/agronomy.ts` 1849, 1893-1900 |
| Frost | GDD set to 0 for the tick; `gradedFrostFactor`, possible `stage: 'failed'` + `deathCause` | `src/farmbench/engine/agronomy.ts` 1376-1392, 1915-1936 |
| Tile storm | `field.drainage.tileBlowout`, tile/waterway condition, queued `repair_tile` work order | `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` (573); `agronomy-field-weather.ts` 187-247 |
| Winter burst | `field.burstUntilDay`, `burstCostPosted`, ledger repair posting | `src/farmbench/engine/water-rights.ts#applyBurstToField` (1125); `src/farmbench/engine/agronomy.ts` 2177-2221 |
| Root frost (stored) | lot `quantity`, `valueCents`, `grade`, `storageQuality.storageLossPct` | `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` (483) |
| Perennial cold | `perennialBlock.frostInjuryPct`, `lastFrostInjuryYearIndex` | `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury` (696) |
| Livestock heat/cold | herd health/value/mortality and realized-loss ledger at Night | `src/farmbench/engine/livestock-tick.ts` 893-984 |
| Event landing | `state.events[]` record with window, severity, `rawSeverity`, `compoundFactor` | `src/farmbench/engine/events.ts` 833-923 |

## Persistence of the first effect

Field state is canonical `FarmState`, so it survives snapshots. The invariant hub
requires standing keys to survive a snapshot write/parse round-trip
(`src/farmbench/engine/state/invariants-standing-reload.ts#assertStandingReloadRoundTrip`)
and validates field chemical state bounds
(`src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`)
**[source-verified]**. There is no per-event "fire and forget" mutation: the
event record, the field stamp and the ledger posting are all state.

Not counted as implemented consequences: `standardCellWeatherFor` (advisory, no
production caller) and `pestPressureIncidentView` (observation-only, never a
canonical `FarmState` member) **[source-verified; committed-artifact
`lat.md/weather.md`, `lat.md/precision-agronomy.md`]**.
