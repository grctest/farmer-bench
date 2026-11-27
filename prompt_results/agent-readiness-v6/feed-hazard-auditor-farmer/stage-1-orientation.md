# Stage 1 — Orientation (feed-hazard auditor)

## Stage verdict

**Partially functional.** Core read tools are live and provider-visible; per-lot risk readouts exist, but no feed-hazard alert or explicit hazard flag reaches observation/herd status.

## Scope

Pre-feed visibility of active feed lot, ration components, reserve quality, moisture, wet-holding clock, mycotoxin index and spoilage warnings via `get_herd_status`, `get_welfare_report`, `get_storage_status`, `get_observation`, `manage_livestock action=inspect`.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `get_herd_status` M/A/E+`*` in `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `get_storage_status` in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `get_observation` in `src/farmbench/tools/registry/observe.ts#observeToolEntries`; registry build in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Provider schema / aliases | All four are `get_*` read tools with closed generated schemas from `src/farmbench/tools/registry.ts#exportToolSchemas`; `providerVisibleTools` hides only placeholders | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` validates against the projected schema and enforces phase/round gates | source-verified |
| Handler | `get_observation` → `src/farmbench/engine/observe.ts#buildObservation`; storage readout → `src/farmbench/engine/drying.ts#preSaleStorageRiskView` called by `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:170` | source-verified |
| Engine mutation | None: read-only stage | source-verified |
| Scheduler / Night caller | Stored lot clocks advanced in `src/farmbench/engine/market-system.ts#createMarketSystem` via `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` validates inventory/herd; `feedLot`, `feedQuality` live on `LivestockHerd` | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts` exposes per-lot `moisturePct`, `mycotoxinRiskIndex`, `wetHoldingHours`, `siloHeatingRisk`; no feed-hazard alert in `src/farmbench/engine/observe-alerts.ts` | source-verified |
| Ledger / NAV / scoring | No posting; `src/farmbench/engine/scoring.ts#scoreFarmRun` reads herd/inventory state | source-verified |

## Positive path

An agent in any phase can call the four read tools; storage status surfaces `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours` and `siloHeatingRisk` from `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, and herd status exposes feed reserve/care state. Ration components are in `herd.feedLot.components` written by the feed handler.

## Negative / guard path

`manage_livestock action=inspect` requires an existing herd; read tools return empty/zero for absent seams. No specific `FEED_HAZARD` alert is published before feeding, and the inventory page has no computed hazard flag, so a text-only agent must infer danger from raw numbers.

## Citations

`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/engine/drying.ts#preSaleStorageRiskView`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed; no committed-artifact or historical claim used as current evidence.

## Stage findings

- FH-77-3 — High — no feed-hazard alert in `observe-alerts.ts` and no hazard flag on the inventory/herd readouts; screening prerequisites are only partially observable.
- FH-77-5 — Medium — `src/farmbench/engine/livestock-depth.ts#feedHazard` only knows four legacy ingredient strings; catalog feed lots rely on the separate tick lot-state branch.
