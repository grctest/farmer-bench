# Gate 6 — Observable and actionable

Crust/frost, drought, pollination and self-heating alerts must disclose cause, severity, ids, deadline and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_observation`, `get_field_status`, `get_crop_guide`, `get_inventory`, `get_notices`. | `tools/registry/observe.ts#observeToolEntries` |
| Registration/availability predicate | Observation entries phase `'*'`. | `tools/registry.ts#availableToolsForState` |
| Handler | `buildObservation` projects alerts, deadlines and opportunities. | `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts` |
| Engine mutation | None; `noticeEnablingTool` resolves codes to registered tools. | `engine/observe-alerts.ts:2524-2526` |
| Scheduler/Night caller | Night emits `SILO_HEATING` and `WET_HOLDING_LIMIT` notices. | `engine/market-system.ts:574-583` |
| Persisted state | `state.notices`, `stand.frostDamagePct`, `stand.floweringHotDays`, `stand.crustLossPct`. | `engine/state/record-state.ts`, `engine/state/field-state.ts` |
| Observation/alert | Frost alert at ≥20% injury; heat alert at hot flowering days; pollination opportunity when sensitivity > 0. | `engine/observe-alerts.ts:1054-1068`, `:2181` |
| Recovery action | `manage_bees`, `manage_storage`, `activate_work_order`. | `engine/bees.ts#pollinationFactor`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | IP identity-gate failures are disclosed at the specialty outlet. | `engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | Alerts advisory; enabling actions post ledger entries. | `engine/ledger.ts#postLedgerEntry` |

`plantingWindowDeadlines` publishes the canola final planting run day with `enablingTool: 'plant_field'`, and frost/heat alerts name the field id. Drought is observable through the ET-deficit diagnostics in `engine/agronomy.ts#waterStressKyDiagnostics` rather than the advisory `waterStressFactor`.

**MISSING — pod-shatter alert:** no alert derives from a canola-specific shatter or seed-drop state, because no such state exists (F-CA-01). The generic harvest moisture/delay loss is disclosed only after the harvest decision, not as a pre-loss shatter-risk warning.

Verdict: Partially functional. Evidence class: source-verified.
