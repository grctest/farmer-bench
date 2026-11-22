# Stage 1 — Orientation

Before placing hives the agent needs to see candidate site scores, nearby stock/water hazards, sensitive neighbours and spray-drift risk. The read surface is only partly healthy: apiary condition and field/weather reads are live, but nothing in `get_apiary_quality`, the apiary alert set, or the generated tool schema exposes the siting score, `siteKind`, drift exposure or neighbours. The agent can see colony health *after* damage, never the hazard that caused it.

## What works

- `get_apiary_quality` is a live read-only tool (`src/farmbench/tools/registry/foundation.ts:95` registration, `:574-580` handler). Its `apiaryQuality` projection (`:382-427`) returns per colony: `honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `buyerStanding`, `extraction`, `chainAudit`, `healthPct`, `population`, `honeyKg`, `miteLevel`, `queenStatus`, `beeFeedTicksRemaining`, withdrawal state and `placement`. `manage_bees action:inspect` adds `condition` (health/population/honey/mite/water/feed ETA) at `registry-livestock-bees.ts:35-55`. [[lat.md/tool-catalog#Observation and memory]]
- `get_field_status` / `get_fields` are registered at `src/farmbench/tools/registry/observability.ts:94-96` and expose field soil/trafficability/stand state; `get_weather_forecast` is registered at `tools/registry/observe.ts:412` with `days`/`field_id` fallback keys (`input-schema-fallbacks.json`). [[lat.md/weather#Forecasts]]
- `buildObservation` runs per round and folds in `apiaryAlerts` (`src/farmbench/engine/observe.ts:959`; `bees.ts:513-590`): out-of-bloom, dead colony, health < 50, mite > 0.4, queenless, low feed ETA and treatment withdrawal. Notice volume is capped but domain notices are included ([[lat.md/tools#Observations]]).
- The apiary tick is a real system: `createApiarySystem` (`bees.ts:595`) is pushed into the canonical system set when the apiary catalog is present (`src/farmbench/engine/systems.ts:16,128,167-168`), so observations reflect a live 1460-tick simulation. [[lat.md/simulation#Tick ordering]]

## What is broken or missing for an AI agent

- **No siting score is readable.** `assessHiveSiting` (`src/farmbench/engine/apiary-quality.ts:364-390`) returns `SITING_OK` / `SITING_STOCK_HAZARD` / `SITING_SPRAYER_ROUTE` plus `colonyHealthPerDay`, `herdHealthPerDay` and a note, but no tool returns that object. `apiaryQuality` (`foundation.ts:382-427`) omits `siteKind`, the code, both per-day hazards and drift exposure; the agent cannot compare candidate sites by hazard.
- **No apiary hazard alert.** `apiaryAlerts` (`bees.ts:513-590`) has no branch for stock route, water point, spray drift, sensitive neighbour or `siteKind`. The only hazard signal is a lagging `HIVE_STOCK_HAZARD` notice appended *after* the health debit (`bees.ts:789-799`); there is no enabling-tool hint telling the agent to `manage_bees action:reposition`.
- **The siting input is hidden from the provider schema.** `siteKind` is accepted by `parseHiveBriefing` (`registry-apiary-upkeep.ts:37,52,86`) but is absent from `tools.manage_bees` in `src/farmbench/tools/input-schema-fallbacks.json` and from `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:115-237`); the generated `inputSchema` is closed (`registry.ts:233-247,376-390`), so a native tool caller cannot advertise or pass it even though the dispatch validator's broad `VALIDATION_ARG_KEYS` (`registry.ts:294-303`) would tolerate it. [[lat.md/tool-domains#Schema fallbacks]]
- **Neighbours are not part of the apiary view.** `nearestSensitiveNeighbour` (`community.ts:234-250`) is never called from `bees.ts` or any apiary tool; the agent sees `buyerStanding` but not the beekeeper/water-body/sensitive-crop neighbours that determine drift complaints ([[lat.md/community-welfare#Community standing]]).
- Two overlapping site vocabularies (`HIVE_SITE_CONSTRAINTS` at `apiary-quality.ts:337-346`, dead outside its own derived type; `HIVE_SITE_KINDS` at `state/foundation-seams.ts:114-122`, the live seam whitelist) make the allowed sites ambiguous to a reader.

## How to fix

- Add `siteKind`, `sitingCode`, `colonyHealthPerDay`, `herdHealthPerDay`, `driftExposureLastDay` and nearest-neighbour distance to the `apiaryQuality` projection (`foundation.ts:382-427`) and to `manage_bees action:inspect` (`registry-livestock-bees.ts:44-54`), sourced from `assessHiveSiting(seam.siteKind)` and `nearestSensitiveNeighbour(state)`.
- Add `sitingAlerts()` and `driftAlerts()` sources to `buildObservation` (`observe.ts:940-969`) with `enablingTool: 'manage_bees'`, `action: 'reposition'`, and a `get_apiary_quality` hint, so a hazard is visible *before* the next tick's health debit.
- Add `siteKind` (plus `waterCheckPassed`) to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts` and regenerate `input-schema-fallbacks.json` so native tool callers can set or clear it; add a dispatch-level test that a `manage_bees place` call carrying `siteKind` validates.
- Collapse `HIVE_SITE_CONSTRAINTS` onto `HIVE_SITE_KINDS` (`foundation-seams.ts:114-122`) so one whitelist governs scoring and tool validation.

## Evidence

Source-verified: `foundation.ts:95,382-427,574-580`; `observability.ts:94-96`; `observe.ts:412,940-969`; `bees.ts:513-590,595,789-799`; `apiary-quality.ts:337-390`; `community.ts:234-250`; `input-schema-fallbacks.ts:115-237`; `input-schema-fallbacks.json tools.manage_bees`; `registry.ts:233-247,294-303,376-390`; `systems.ts:16,128,167-168`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
