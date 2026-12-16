# Stage 3 — Bloom and tending

**Verdict: fully functional.** Phenology, heat-rule routing, scouting, spraying, irrigation, greenhouse and beneficials all act on the flower stand through the shared crop paths.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, `release_beneficials` | source-verified |
| Reachable | pass | standard crop prerequisites (stage, labels, water, pests) | source-verified |
| Executed | pass | `stageForGdd` (`phenology.ts`), `floweringHeatGroup` (`crop-zones.ts`), `FLOWERING_HEAT_RULES` (`timing-curves.ts`), label checks, irrigation | source-verified |
| Effective | pass | flowering stage opens the cut window; heat group routes flower ids into the calibrated heat rule so hot bloom lowers grade; label/REI gates apply like any crop | source-verified |
| Observable | pass | field status stage, pest pressure, spray blocks, work windows | source-verified |
| Settled/durable | pass | stand GDD/health, spray stamps, irrigation state persist | source-verified |

## Trace

- Engine: `stageForGdd` (`phenology.ts`), `FLOWERING_GDD_FRACTION`, `floweringHeatGroup` (`crop-zones.ts`), `FLOWERING_HEAT_RULES` (`timing-curves.ts`), `checkApplicationLabel`/`applicationViolationReasons` (`application-constraints.ts`), `dailyWeather`/`fieldWeather`.
- Tools: field-work and greenhouse entries (`registry/field-work.ts`, `registry/advanced-systems.ts`).
- Persisted state: stand stage, GDD, health, pest levels, REI.
- Observation: alerts and advisories.
- Ledger/NAV: input, fuel, wages.

## Notes

The heat-rule half of AUD-02 is resolved: both flower ids are routed and both have entries. Flower tending is not a separate tool; it is the generic crop path, which is acceptable because the flower-specific parts are identity, units, cut window and grade.
