# Stage 1 — Orientation

Can the information-first agent see its fields, zones, climate, advice and alerts, and know what information is stale?

Intended behavior: `lat.md/crops.md#Crop development` and `lat.md/precision-agronomy.md#Precision agronomy` frame information as the input to decisions; `lat.md/information-programs.md#Advice and rumours` says sources differ in accuracy/bias; `lat.md/weather.md#Climate regimes` describes catalog-backed regimes read through `get_climate`; `lat.md/tool-catalog.md#Observation and memory` assigns these reads to the observe domain. `lat.md/agent-readiness.md#Post-v2 remediation pass` records that observation now publishes labelled opportunities and deadlines.

## What works now

- `get_field_status` is reachable and now reports management zones through the merged seam. After a precision-grid soil test the seed-1 probe returned `zoneCount:3`, three `Z-01..Z-03` rows and three prescriptions (`src/farmbench/tools/registry/observability.ts:129` calls `describeManagementZoneSeam`; `src/farmbench/engine/crop-zones.ts:1003-1059`).
- `get_zone_detail({fieldId:'F-001',zoneId:'Z-01'})` now resolves under `standard`: it reads `field.zones ?? field.managementZones` (`src/farmbench/tools/registry/observability.ts:248-259`). This closes v2's NEW-2.
- `get_advice` never publishes hidden truth. Probe `ADVICE_OBS_KEYS = ["sourceId","kind","value","error","accuracy","bias","conflictOfInterest"]`; the engine's `truth` field is destructured away before return (`src/farmbench/tools/registry/info-advice.ts:185-186`).
- Advice fidelity is exposed: the response carries `observationFidelity` (`info-advice.ts:249`), and probe showed 1.0 with no hardware versus 0.455 with `market_terminal` + `market_news`.
- `get_observation` carries `opportunities[]` with `id/tool/label/requires` and named deadlines; `AlertObservation` now has an optional `enablingTool` (`src/farmbench/engine/observe.ts:292-315,858,981-990`), so several alerts are actionable (seed-1 probe: `H-001 ... call get_herd_status and treat`).
- All orientation tools are exposed: `listTools()` (401 tools this session) contains `get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`, `get_observation`, `get_profit_levers`.

## What is broken or missing now

- **`get_management_zones` contradicts `get_field_status` (PA-4, High).** Immediately after the soil test, the probe returned `zoneCount:0, zones:[]` while the field carried three management zones. The tool delegates to `describeFieldZones` (`src/farmbench/tools/registry/advanced-systems.ts:1499,1565`), which only reads `field.zones ?? []` (`src/farmbench/engine/field-zones.ts:450-469`). The fixed reader `describeManagementZoneSeam` exists but is wired only into `get_field_status`.
- **`get_climate` is an empty shell under `standard` (PA-19, Medium).** Probe returned `{regime:null, history:[], definition:null}`; no tool activates a regime (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `get_climate` at `:1624`). The agent cannot act on the weather/climate information product described in `lat.md/weather.md#Climate regimes`.
- **Opportunities never point at information tools (NEW-6, Low).** Seed-1 probe opportunities were `poultry`, `crop`, `livestock_processing`, `herd` with generic prerequisites — no `soil_test`, `scout_field`, `order_imagery` or `get_advice` entry, even after information domains were active. The four-item slice does not rotate to newly active information domains.
- **Staleness is only partly signalled (PA-12 residual).** `AlertObservation.enablingTool` is populated for notice-derived alerts via `noticeEnablingTool` (`observe.ts:981-990`), but the information-specific generators — `imageryAlerts` (`src/farmbench/engine/imagery.ts:295-314`), `consultationAlerts` (`src/farmbench/engine/consultation.ts:314-331`), `lettersAlerts` (`src/farmbench/engine/letters.ts`) — still emit bare text with no enabling-tool field, and imagery fires only after expiry. Seed-1 alerts were bare `"Unrouted letter: …"` messages.

## Exact fixes

1. **PA-4:** in `src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool` (around `:1565`), call `describeManagementZoneSeam(state, fieldId)` instead of `describeFieldZones`, or merge `field.managementZones` into `describeFieldZones` in `src/farmbench/engine/field-zones.ts:450-469`. Add a regression asserting `zoneCount === 3` after `soil_test {samplingMode:'precision_grid'}` under `standard`.
2. **PA-19:** return an explicit neutral-regime object from `get_climate` (`advanced-systems.ts:1624`) or add a `set_climate_regime` tool gated to `standard` if climate is a purchasable information product; then update `lat.md/weather.md#Climate regimes` to match.
3. **NEW-6:** extend `observe.ts` opportunity selection (`:841`) with information-domain entries whose `requires` is satisfied (e.g. `soil_test` when no zones exist, `order_imagery` when no fresh reading exists) and rotate the four-item slice by active domains.
4. **PA-12 residual:** add `enablingTool` to the objects emitted by `imageryAlerts`, `consultationAlerts` and `lettersAlerts`, and surface imagery before `validUntilDay` rather than only after expiry.
