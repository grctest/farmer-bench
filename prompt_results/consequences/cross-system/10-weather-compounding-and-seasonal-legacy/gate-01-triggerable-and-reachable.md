# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Seeded hazards are live: `src/farmbench/engine/events.ts#createEventSystem`, `#rollEvents`, `#armCatalogEvent` (via the `arm_disaster_campaign` tool in `src/farmbench/tools/registry/events.ts#eventsToolEntries`); `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule`.
- Weather generation: `src/farmbench/engine/weather.ts#dailyWeather`, `#createClimateSystem`, `#advanceClimateState`.
- Field settlement: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` called from the agronomy tick.
- Public work: `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`; `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`.
- Admission: `src/farmbench/tools/registry.ts#availableToolsForState`.
- Every hazard family in the catalog has non-zero annual probability (committed-artifact, `lat.md/weather.md`).
