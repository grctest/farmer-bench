# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_field_status`, `get_field_microclimate`, `get_weather_forecast`, `get_crop_guide`, `get_replant_advice` registered |
| Reachable | Pass - phase `*` reads |
| Executed | Pass (source) |
| Effective | Pass (source) - GDD, stage, predicted flowering, local weather project from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Replant advice tool is registered at order 1.95, phase `*`, read-only | `src/farmbench/tools/registry/observability.ts` (`get_replant_advice`, line 2734) | SV |
| Predicted flowering is advisory, from a calibrated daily GDD | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`, `#CALIBRATED_DAILY_GDD` | SV |
| Stage is derived from GDD | `src/farmbench/engine/phenology.ts#stageForGdd`, `#stageForStandGdd` | SV |
| Field microclimate read exists | `src/farmbench/tools/registry/quotes.ts` (microclimate read path) | SV |
| Crop guide publishes window/stage guidance | `src/farmbench/tools/registry/observability.ts#getCropGuide` | SV |

## Trace

- Tools: read-only, phase `*`.
- Availability: real field id for replant advice; unknown id returns `UNKNOWN_ID`.
- Handler/engine mutation: none.
- Scheduler/Night: none.
- Persisted state: reads stand `plantingDay`, `crustRain48hMm`, emerged population.
- Observation: replant block with trigger, crust loss, feasibility.
- Ledger/NAV: none.
- Rejection/recovery: unknown field is a typed rejection.

## Notes

The advice is a read; it never books replanting.
