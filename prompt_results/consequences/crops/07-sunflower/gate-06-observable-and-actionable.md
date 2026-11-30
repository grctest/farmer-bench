# Gate 6 — Observable and actionable

Frost, head-rot, pollination and self-heating alerts must disclose cause, severity, ids, deadline and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_observation`, `get_field_status`, `get_crop_guide`, `get_inventory`, `get_notices`. | `tools/registry/observe.ts#observeToolEntries`, `tools/registry/observability.ts#observabilityToolEntries` |
| Registration/availability predicate | Observation tools are phase `'*'`, available in every phase. | `tools/registry.ts#availableToolsForState` |
| Handler | `buildObservation` projects fields, alerts, deadlines and opportunities. | `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts` |
| Engine mutation | No mutation; `noticeEnablingTool` maps alert codes to registered tools. | `engine/observe-alerts.ts:2524-2526` |
| Scheduler/Night caller | Night emits `SILO_HEATING` and `WET_HOLDING_LIMIT` notices with `enablingTool: manage_storage`. | `engine/market-system.ts:574-583`, `engine/observe-alerts.ts` |
| Persisted state | `state.notices`, `field.cropStand.frostDamagePct`, `field.cropStand.floweringHotDays`. | `engine/state/record-state.ts`, `engine/state/field-state.ts` |
| Observation/alert | Frost alert `crop:frost:<fieldId>` at ≥20% injury; pollination opportunity gated by `pollinationSensitivity(stand.cropId) > 0`. | `engine/observe-alerts.ts:1054-1060`, `:2180-2181` |
| Recovery action | `manage_bees` books hives; `manage_storage` aerates; `plant_field` replants. | `engine/bees.ts#pollinationFactor`, `engine/drying.ts#mycotoxinRiskIndex` |
| Buyer/disposal gate | `CONTRACT_FALLBACK_APPLIED` alert names `sign_marketing_contract` with 0.8 factor. | `engine/observe.ts:458-473` |
| Ledger/NAV settlement | Alerts are advisory and do not post ledger entries; enabling actions do. | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` |

Verified: frost and heat alerts appear with field ids, pollination opportunities are published when `pollinationSensitivity('sunflower') = 0.5 > 0`, the `CONTRACT_FALLBACK_APPLIED` alert reports the exact 0.8 factor and a resolving tool, and oilseed self-heating emits `SILO_HEATING` with `manage_storage`. `plantingWindowDeadlines` publishes a `plant_field` deadline at the final planting run day.

**MISSING — head-rot and bird-risk alerts for a standing sunflower:** no alert derives from `sclerotiniaDiseasePressure` for sunflower and no bird-exposure notice is published; `scout_wildlife` exists but has no sunflower damage threshold consumed by an alert. F-SF-01, F-SF-02.

Verdict: Partially functional. Evidence class: source-verified.
