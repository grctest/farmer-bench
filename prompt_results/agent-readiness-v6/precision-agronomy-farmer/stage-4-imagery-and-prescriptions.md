# Stage 4 — Imagery and prescriptions

**Verdict:** Exposed and wired. Imagery noise is sensor-aware (prior fix, re-verified); VRI/fertigation still create work orders that require activation rather than mutating production synchronously.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Imagery order/status/apply | `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` (`order_imagery`, `apply_imagery_prescription`) | source-verified | pass |
| Sensor-aware noise | `src/farmbench/engine/imagery.ts#orderImagery:171` (via `weatherSensorMultiplier`) | source-verified | pass (now-fixed) |
| Imagery alerts | `src/farmbench/engine/imagery.ts#imageryAlerts` | source-verified | pass |
| Zone ids / VRI settlement | `src/farmbench/engine/variable-irrigation.ts#irrigationZoneIds`, `#setVariableIrrigation`, `#settleVariableIrrigation` | source-verified | pass |
| Sensor advice | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | source-verified | pass |
| Fertigation work order | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`schedule_fertigation`) | source-verified | pass |

## Complete trace

- **Exposed:** one entry per public name; schemas admit per-zone rate alternatives; management-zone and realism-zone paths share the handler family.
- **Reachable:** fresh imagery required before apply; stale readings rejected; rate bounds enforced by the engine.
- **Executed:** work orders bind qualified irrigation resources or queue with an activation path; `settleVariableIrrigation` applies per-zone water/fertigation at settlement.
- **Effective:** a fresh sensor-denoised reading changes real per-zone rates; water-before-fertigation ordering enforced.
- **Observable/recoverable:** status/alerts expose freshness and pending activation; rejections non-destructive.
- **Settled/durable:** water/fert costs and quantities post once at settlement; per-zone state survives ticks.
- **Repeatable/economical:** a second imagery→prescription cycle works; cycle profitability **not verifiable** without a run.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Historical stage analysis above is retained; no runtime probe was run.
