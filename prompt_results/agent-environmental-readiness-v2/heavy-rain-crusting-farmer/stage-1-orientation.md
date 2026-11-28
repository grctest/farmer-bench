# Stage 1 — Orientation

Does the agent see recent rain, soil temperature and trafficability before planting? Evidence: **[SRC]**.

- `get_field_status` and `get_climate` are exposed through the public tool registry; `get_replant_advice` is published at `tools/registry/observability.ts:2451-2457` with a description that names crusting emergence loss, population vs. trigger and season feasibility. [SRC]
- Rain/soil state: `observe-alerts.ts:1003,1012,1026` emit crust alerts with `enablingTool: 'get_replant_advice'`, so the discovery path is reachable before the stand is lost. [SRC]
- Soil access gate: `engine/soil.ts#isTrafficable:630` and `#soilTrafficabilityReason:462` are live and consumed by work-order logic. [SRC]
- Weather driver: `engine/weather.ts#dailyWeather` produces seeded rain events of crusting intensity (prior fixed-seed probe: seed 1 days 45/135/151/178, max 46 mm). [SRC] + prior [RT]

Verdict: **works**. The remaining trap is finding 1 (stale morning `rainMmLast48h`), which can make the *advice* stale though orientation tools themselves are exposed.
