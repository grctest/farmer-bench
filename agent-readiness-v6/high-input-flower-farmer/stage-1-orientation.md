# Stage 1 — Orientation (high-input premium flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `get_protected_structure_status`, `get_climate`, `get_field_status`, `get_observation`, `get_profit_levers`: covered acres, climate/humidity, transparent bloom alerts, crop compatibility, and the next enabling tool before committing capital.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries:38`; `src/farmbench/tools/registry/advanced-systems.ts` (`get_protected_structure_status`, `get_climate` at `:1679` family); `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:16` | source-verified | Read tools registered once; no duplicates (`registry.ts#TOOL_BY_NAME:638`). |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified | Provider-visible generated schemas. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Read path. |
| Handler | `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse:410`; `src/farmbench/engine/protected-cultivation.ts#frostBufferC:92` | source-verified | Sticky counts and frost buffer readable. |
| Engine mutation | none (read-only) | source-verified | — |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Climate drifts nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState:1006` | source-verified | Protected-field bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280`; `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717` | source-verified | Alerts/opportunities published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78` | source-verified | Structures in NAV; no flower bucket. |
| Crop compatibility | `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59`; `src/farmbench/engine/crop-zones.ts#floweringHeatGroup:1201-1235` | source-verified | No flower id; no flower bloom advisory. |

## Positive path

All five orientation tools are live: `greenhouseToolEntries:38` exposes `manage_greenhouse` status, `scoutGreenhouse:410` produces noisy sticky-card counts, `frostBufferC:92` exposes the protected frost buffer, `assertGreenhouseState:1006` bounds the seam, and `buildObservation:2280` publishes opportunities. A premium-input agent can orient on covered acres, humidity and climate for a supported crop.

## Negative / guard path

Crop compatibility fails the persona: `CROP_IDS:43-59` has no flower, `floweringHeatGroup:1201-1235` returns `undefined` for a flower, and no status/lever payload publishes flower prerequisites. `get_profit_levers:16` has no premium-flower lever. Bloom alerts are transparent only for catalog crops; there is no flower bloom alert to read before committing structure capital.

## Findings

- **HF-01 (Critical):** no flower crop id — see [findings-and-fixes.md](findings-and-fixes.md).
- **HF-07 (Medium):** no flower compatibility/next-tool published at orientation.
