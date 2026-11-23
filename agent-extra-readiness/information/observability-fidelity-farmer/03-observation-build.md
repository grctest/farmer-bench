# Stage 3 — Observation build

This stage verifies that `buildObservation` is derived from canonical state with fidelity applied only at a later presentation layer.

## Live caller chain

- `src/farmbench/engine/observe.ts#buildObservation:667-…` is called by `cachedObservation:89-108` (identity-keyed cache), which is called by `src/farmbench/providers/prompt.ts#buildDayPrompt:216-228`.
- The dispatcher's `get_observation` handler reaches the same builder, then wraps it with session context in `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:56-68`.
- `src/farmbench/validity/performance.ts:169` also benchmarks `buildObservation(run.state)` directly.

## Verdict: fidelity is correctly applied after the observation is built

`ObservationOptions` (`observe.ts:615-628`) contains only `includeYesterday`, `transcript`, `navCents` and `rounds`; there is no `level`, `seed` or `fidelity` input. The field/herd projections in `buildObservation:672-748` read `field.soil.waterMm`, `field.soil.temperatureC`, `field.gddAccrued`, `herd.healthPct` and `herd.feedReserveKg` verbatim. Probe §8 confirmed:

- `obs.fields[0] = {id:"F-001", soilWaterMm:140, soilTemperatureC:10, gddAccrued:0, soilNitrateKgHa:35}` at every level.
- `applyObservability` changes the copy (`soilWaterMm 148.57`, `soilTemperatureC 9.2`) but leaves both the `FarmState` and the original observation JSON unchanged.
- `cachedObservation` keys by state identity plus options (`observe.ts:60-80`), so a fidelity-transformed view is never written back into the shared cache.

This part of the intent holds: **no fidelity reaches canonical state through the observation builder**. The state-hash divergence reported elsewhere comes from run-config/provenance stamping (F1), not from `buildObservation`.

## What the agent sees before it acts

`lat.md/tools.md#Observations` lists the promised view: readiness, pendingInputs, work orders, alerts, deadlines, NAV, opportunities. Probe §9 found 403 registered tools but only `get_observation` with a fidelity/observability-related name; the active level is instead discoverable from the `observability` metadata embedded in the prompt/observation. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:374-378` and `#toolArgSchema:553` are live via `src/farmbench/tools/registry.ts:238-243,297-298,338-342`, so read/enabling tools are schema-visible; this seam is not the source of the fidelity leak.

## Residual risk

Because the projection happens *after* `buildObservation` at two separate boundaries (prompt rendering and read-tool results), there is no single place that can answer "give me the canonical value behind this noisy reading." That missing capability is F6. Keep `buildObservation` fidelity-free; fix the surrounding surfaces instead.
