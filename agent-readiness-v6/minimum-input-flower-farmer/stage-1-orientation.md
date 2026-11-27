# Stage 1 — Orientation (minimum-input flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation`: can the agent see the cheapest seed lots, current stand/quality state, no-input options, and the next enabling tool before buying anything?

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries:136` (`get_input_market`); `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:16` | source-verified | Read tools registered once; no duplicate (`registry.ts#TOOL_BY_NAME:638`). |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | Provider-visible; generated schemas. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Read-only path. |
| Handler | `src/farmbench/engine/input-market.ts#placeInputOrder:532`, `#supplierOrderFill:127`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Market lots and opportunities published. |
| Engine mutation | none (read-only) | source-verified | — |
| Scheduler / Night caller | not applicable | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | — |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Alerts/deadlines visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | No low-input flower lever in NAV. |
| Seed/cost data | `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59`; `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre:193` | source-verified | Cheapest lots are catalog crop seed only; no flower seed SKU. |

## Positive path

`get_input_market`, `get_field_status`, `get_profit_levers` and `get_observation` are live generic reads. `inputsToolEntries:136` publishes input lots, `profitLeversToolEntries:16` lists cost-saving levers with prerequisite tools, and `buildObservation:2280` publishes opportunities/deadlines, so a low-input agent can orient on catalog crops and their seed costs.

## Negative / guard path

The min/max flower edge cannot be discovered: no flower seed SKU exists (`CROP_IDS:43-59`), `get_profit_levers` has no low-input flower lever (`profit-levers.ts:16`), and `buildObservation` has no flower opportunity. `seedRateSeedsPerAcre:193` derives rates for catalog crops only. Cheapest-lot discovery therefore returns grain/produce seed, not flower seed; the agent has no way to name the strategy before buying.

## Findings

- **MF-01 (Critical):** no flower id/seed SKU — see [findings-and-fixes.md](findings-and-fixes.md).
- **MF-06 (Medium):** no low-input flower lever or observable eligibility published.
