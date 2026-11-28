# Stage 4 — Imagery and prescriptions

**Verdict:** Exposed and wired. Imagery noise is now sensor-aware (recent fix); VRI/fertigation still create work orders that require activation rather than mutating production synchronously.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Imagery order/status/apply | `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` (`order_imagery` :26, `apply_imagery_prescription` :57) | source-verified | pass |
| Freshness + sensor-aware noise | `src/farmbench/engine/imagery.ts#orderImagery` (noise multiplied by `weatherSensorMultiplier`, commit `b22a8a34`) | source-verified | pass (now-fixed) |
| Imagery alerts | `src/farmbench/engine/imagery.ts#imageryAlerts` | source-verified | pass |
| Zone ids / VRI settlement | `src/farmbench/engine/variable-irrigation.ts#irrigationZoneIds:42`, `#setVariableIrrigation:138`, `#settleVariableIrrigation:99` | source-verified | pass |
| Sensor advice | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice:65` | source-verified | pass |
| Fertigation work order | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`schedule_fertigation` :335) | source-verified | pass |

## Complete trace

- **Exposed:** one entry per public name; schemas admit per-zone rate alternatives; management-zone and realism-zone paths share the same handler family.
- **Reachable:** fresh imagery is required before `apply_imagery_prescription`; stale readings are rejected; caller rate bounds are enforced by the engine, not the caller.
- **Executed:** work orders bind qualified irrigation resources or queue with an activation path; `settleVariableIrrigation` applies per-zone water/fertigation at settlement, not at order time.
- **Effective:** a fresh, sensor-denoised reading changes real per-zone rates; water and fertilizer ordering is enforced (water before fertigation).
- **Observable/recoverable:** `get_imagery_status`, imagery alerts and VRI status expose freshness and pending activation; rejections are non-destructive.
- **Settled/durable:** water/fert costs and quantities post once at settlement; persisted per-zone state survives ticks.
- **Repeatable/economical:** a second imagery→prescription cycle works; guard paths fail safely. Profitability of the cycle is **not verifiable** without a runtime run.
- No open finding in this stage.
