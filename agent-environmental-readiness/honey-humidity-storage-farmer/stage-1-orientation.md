# Stage 1 — Orientation

**Question:** can the agent see honey grade, storage conditions, and residue holds before deciding what to do?

**Answer:** partly. Grade, buyer standing, extraction labour and withdrawal state are visible through `get_apiary_quality` and `manage_bees grade`; storage conditions and humidity risk are not visible anywhere on the public surface.

## What works

- `get_apiary_quality` is a real, registered read tool (`src/farmbench/tools/registry/foundation.ts#foundationToolEntries:93-100`; dispatch at `:574-580`). Its helper `apiaryQuality` (`:382-427`) returns per-colony `honeyGrade` (stored or derived), `honeyMoisturePct`, `honeyFloralPurityPct`, `buyerStanding` (score/band), `extraction` labour from `extractionLabour({honeyKg})`, `chainAudit` rows, `healthPct`, `population`, `honeyKg`, `miteLevel`, `queenStatus`, `beeFeedTicksRemaining`, `honeyWithdrawalUntilTick` and `honeyWithdrawalActive`, and `placement`. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `manage_bees action=grade` / `honey_grade` is routed in `manageBees` (`src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees:74-76`) to `manageBeesGrade` (`registry-livestock-bees-actions.ts:1117-1143`), which returns per-colony `grade`, `moisturePct`, `floralPurityPct`, `crystallized`, `residueViolation`, `priceMultiplier` and `issues` from `honeyGrade`. It is read-only (`state` returned unchanged) — appropriate for an advisory.
- `manage_bees action=inspect` (`registry-livestock-bees.ts#manageBees:33-56`) returns the full apiary entry plus a `condition` slice (health,population,honey,mite,water,feed ETA).
- `buildObservation` publishes a compact `ApiaryObservation` (`src/farmbench/engine/observe.ts#ApiaryObservation:212-224`, built at `:749-763`, attached at `:1249`) with `withdrawalActive`, `buyerStanding` band, `inBloom`, and core colony vitals. `apiaryAlerts` (`:959` → `src/farmbench/engine/bees.ts#apiaryAlerts:513-592`) emits bloom, dead-colony, low-health, high-mite, queenless, low-feed and **withdrawal** alerts. So the residue hold IS agent-visible. [[lat.md/tools#Agent tools#Observations]]
- Dispatcher plumbing is real: `createSession` (`src/farmbench/runner/dispatcher.ts#createSession:360`) and `invokeTool` (`:803`) gate by phase/round and record transcripts; `manage_bees` is registered for M/A/E in `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries:31-43`. [[lat.md/tools#Agent tools#Dispatcher sessions]]

## What is broken or missing for an AI agent

- **Storage conditions are invisible.** No observation field, no `get_apiary_quality` field, and no alert carries `tempC`, `humidityPct`, `days`, `keepable`, `lossPct`, or `gradeAfterDays`. The only way to see them is to call `manage_bees action=storage` and read its `data` — but that tool's inputs are caller defaults and its outputs are advisory (Stage 3). An agent cannot discover that its honey is being held in warm/humid conditions from state.
- **Grade is a derived view, not a stored truth until harvest.** `apiaryQuality` uses `entry.honeyGrade` if set, else re-derives from `honeyMoisturePct ?? 17.5` / `honeyFloralPurityPct ?? 92` (`foundation.ts:387-394`). Before the first harvest an untouched apiary reports grade A by construction, not by measurement.
- **Provider schema hides the quality inputs.** `manage_bees` provider-facing keys (`src/farmbench/tools/input-schema-fallbacks.json`, merged with `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:115-233`) expose `moisturePct` but not `floralPurityPct`, `crystallized`, `residueViolation`, `tempC`, `humidityPct`, or `days`. The agent cannot ask "what if I store this cool?" through a native tool call. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- `get_apiary_quality` has no single "storage risk" line, so the opportunity list from `visibleProfitOpportunities` / `get_profit_levers` cannot point at storage as a lever. [[lat.md/tools#Agent tools#Observations]]

## How to fix

1. Extend `ApiaryObservation` (`observe.ts:212-224`) with `honeyGrade`, `residueViolation`, and a `storage` slice carrying `tempC`/`humidityPct`/`days`/`keepable`/`lossPct`/`gradeAfterDays`, populated once storage conditions are persisted by Stage 3's fix.
2. Add a `storageAlerts()`/`humidityRiskAlerts()` source to `buildObservation` (`observe.ts:930-960` alert assembly) with `enablingTool: 'manage_bees'` and the exact `action:'storage'` arguments, so a warm/humid or cold-crystallizing lot surfaces before sale.
3. Add the storage/grade argument keys (`tempC`, `humidityPct`, `days`, `floralPurityPct`, `crystallized`, `residueViolation`) to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts`, and regenerate `input-schema-fallbacks.json`, so native tool-callers can actually drive the advisory tools.

## Evidence

Source-verified: `foundation.ts:93-100,382-427,574-580`; `registry-livestock-bees.ts:24-95`; `registry-livestock-bees-actions.ts:1117-1143`; `observe.ts:212-224,749-763,959,1249`; `bees.ts:513-592`; `apiary.ts:31-43`; `input-schema-fallbacks.ts:115-246`; `dispatcher.ts:360,803`. Runtime probe unavailable (environment EIO) — see folder README.
