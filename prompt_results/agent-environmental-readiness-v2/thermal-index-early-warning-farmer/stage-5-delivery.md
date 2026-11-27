# Stage 5 — Delivery

**Question:** do indices and danger flags reach the agent through observation/tools before losses?

**Source-verified chain:**
- `src/farmbench/engine/observe.ts:2280-2286` — `buildObservation` → `buildObservationContext` → `projectHerdBlocks` (`observe-views.ts:2053`, called at `:2406`) → per-herd thermal fields at `:2102-2124`.
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` exposes `get_observation` at order 0 (`tool-catalog.md#Observation and memory`), phase `'*'`, so the agent can read indices in any interactive window.
- `src/farmbench/tools/registry/foundation.ts:395-410` duplicates the same computation in `get_herd_status`; both call the same `livestock-depth.ts` helpers, so values agree.
- `src/farmbench/tools/input-schema-fallbacks.ts` covers advisory-tool argument keys generally (`ENV_READINESS_HANDLER_ARG_KEYS` at `:290-437` includes `airTemperatureC`, `relativeHumidityPct`, `ventilationOn`, `airflowHours`); there is **no dedicated advisory tool whose output is an index payload** — delivery is via observation only.

**Assessment:** Delivered early and consistently through the default observation; no enabling tool required. The lack of a named "thermal advisory" tool is not a functional block, but an agent scanning the tool catalog for "warning" tools will not find one (MEDIUM documentation gap).

**Fix:** document in `lat.md/information-programs.md` that thermal warnings are observation fields, not advice-market products; optionally add a read-only `get_thermal_status` entry in `registry/observability.ts` that reuses the same helpers.
