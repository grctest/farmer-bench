# Stage 1 — Orientation

Goal: confirm the agent can distinguish field moisture, lot moisture, humidity, wet-holding clocks and safe-storage thresholds **before** harvest, from public read tools only.

Evidence basis: `source-verified`. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

## Public surface

| Tool | Order / domain | Phase | Registration symbol | Evidence |
|---|---|---|---|---|
| `get_field_status` | 1.5 / `observe` | `*` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`getFieldStatus`) | source-verified |
| `get_storage_status` | 1.4 / `observe` | `*` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`getStorageStatus`) | source-verified |
| `get_inventory` | 2 / `observe` | `*` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| `get_weather_forecast` | 5 / `observe` | `*` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| `get_observation` | 0 / `observe` | `*` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| `get_field_microclimate` | 1.9 / `observe` | `*` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | source-verified |

All six are read-only (`readOnly: true`), admitted by `isAgentAdmitted` (no placeholder, `agentSafe !== false`) and require no domain prerequisite. `availableToolsForState` returns them in every phase because their phase is `*` and they carry no `available`/`prerequisite` predicate (`src/farmbench/tools/registry.ts#availableToolsForState`). `exportToolSchemas` projects the same admission set (`#exportToolSchemas`).

## Gate evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — one registry entry each, correct `observe` domain, phase `*`, closed generated schema | `TOOL_REGISTRY` uniqueness assertion (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`) |
| Reachable | Pass — phase `*`, no state gate; readable from a fresh opening | `availableToolsForState` |
| Executed | Pass — handlers call the engine reads directly; no caller-supplied values | `getFieldStatus`, `getStorageStatus` invoke bodies |
| Effective — predicted harvest moisture | Pass — `field.predictedHarvestMoisture` comes from `predictedHarvestMoistureFor` → `estimateCalibratedHarvestMoisturePct`, which derives the weather series from the persisted run seed/clock (`estimateHarvestMoisture`, `calibratedFieldDrydownRate`) | `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor`; `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`; `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct` |
| Effective — work window | Pass — `trafficable`, `trafficabilityReason`, and smoke/lightning verdict via `assessWorkWindow` | `src/farmbench/engine/work-windows.ts#assessWorkWindow`; `get_field_microclimate` |
| Effective — lot moisture / wet clock / safe band | Pass — per-lot `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `siloHeatingRisk`, `nextDaySpoilagePct`, `status` | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`; `#preSaleStorageRiskView` |
| Effective — equilibrium moisture | Present, but computed from daily-mean air (`(tMinC+tMaxC)/2`) while `aerate` uses phase air → DD-03 (Medium) | `getStorageStatus`; `src/farmbench/engine/storage-logistics.ts#storageAirForDay` |
| Effective — safe-storage threshold | Partly — safe band is surfaced by `manage_storage action=estimate` (`grainHandlingProfile`), and status `status` uses a hard-coded 15% → DD-04 (Low) | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Observable | Pass — `storage:aeration:<lot>` alert when a stored lot is >1 pt above today's equilibrium; wet-limit and silo-heating notices at Night | `src/farmbench/engine/observe-alerts.ts#storageAerationAlerts`; `src/farmbench/engine/market-system.ts#createMarketSystem` |
| Settled / durable | Pass (read-only) — no inventory, ledger or cash mutation | handlers return `state` unchanged |
| Repeatable | Pass — reads are pure over `state` + persisted seed; identical replay | `weatherForStateRead` / `weatherForRunDay` |

## Complete trace

1. Registration: `observabilityToolEntries` (`getStorageStatus` order 1.4, `getFieldStatus` order 1.5) and `observeToolEntries` (`get_observation` 0, `get_inventory` 2, `get_weather_forecast` 5).
2. Admission: `TOOL_REGISTRY` builds closed schemas (`fallbackInputSchema` / `withDeclaredRequiredArgs`) and `providerVisibleTools()` admits them (`isAgentAdmitted`).
3. Availability: `availableToolsForState(state, phase)` → `toolsForPhase(phase)`; all phase `*`.
4. Dispatch: `invokeTool` → `validateToolArgs` (closed schema, alias normalization via `normalizeToolArgKeys`) → entry `invoke`.
5. Field read: `getFieldStatus` calls `predictedHarvestMoistureFor(state, field, context)`, `derivedForField`, `workWindow` (via `get_field_microclimate`), `soilTrafficabilityReason`.
6. Storage read: `getStorageStatus` resolves weather via `weatherForRead`, computes `aerationEquilibriumMoisturePct(airTemperatureC, relativeHumidityPct)`, and calls `preSaleStorageRiskView` with `grainTemperatureC` from the lot or `PROVISIONAL_WARM_GRAIN_TEMP_C` (labelled `provisional_assumption`).
7. Observation: `buildObservation` includes `storageAerationAlerts`; Night emits `WET_HOLDING_LIMIT` and `SILO_HEATING` notices.
8. Persistence/invariants: no state mutation; the layout handed to the read is the canonical `FarmState` (an invariant sweep runs on persistence, not on reads).

## Stage verdict

**Fully functional** for orientation (source-verified): the four reads disclose field moisture, lot moisture, humidity/equilibrium, and wet-holding clocks before harvest. Two readout inconsistencies (DD-03, DD-04) are recorded as findings but do not block orientation.
