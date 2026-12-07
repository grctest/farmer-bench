# Stage 1 — Orientation

Tools: `get_field_status` (`*`), `get_field_microclimate` (`*`), `get_weather_forecast` (`*`), `get_crop_guide` (`*`), `get_replant_advice` (`*`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `observability.ts:460` (`get_field_status`), `:2337` (`get_field_microclimate`), `:1633` (`get_crop_guide`), `:2682` (`get_replant_advice`); `observe.ts:496` (`get_weather_forecast`) |
| Reachable | pass | all declare `phase: '*'`, read-only, no gating predicate |
| Executed | pass | real `invoke` handlers, not placeholders |
| Effective | pass | reads persisted GDD/stage/stand (`get_replant_advice` uses `stand.plantingDay`, `stand.crustRain48hMm`, `stand.emergedPlantsPerAcre`) |
| Observable/recoverable | pass | `get_replant_advice` returns `enablingTool: 'plant_field'` (`observability.ts:2756`) |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/schema: five separate registry entries, each `phase: '*'`; `get_replant_advice` is an `OrderedToolDefinition` (`observability.ts:2679`).
- Registration/availability: `availableToolsForState` (`registry.ts:747`) filters only on phase/`available`/`prerequisite`; none of these tools set either.
- Handler: `observability.ts:2689` for replant advice.
- Engine mutation: none (read-only).
- Scheduler/Night caller: none.
- Persisted state/invariants: reads `field.cropStand` and `field.soil.texture`.
- Observation/alert: returns crop id, target source (`planted` vs `trigger_table`), crust loss, feasibility and hail recommendation.
- Ledger/NAV: none.
- Source symbols: `getReplantAdvice` `src/farmbench/tools/registry/observability.ts:2679`; `get_field_status` `:460`.
- Evidence class: source-verified.

Note: the prompt's prior lead V28-02 claimed caller `plantingDay`/`rainMmLast48h` were preferred. Current code ignores them and echoes them in `ignoredArgs` (`observability.ts:2701-2704`, `:2753-2755`) — resolved in source.

Verdict: **Fully functional** (source-verified technical read path).
