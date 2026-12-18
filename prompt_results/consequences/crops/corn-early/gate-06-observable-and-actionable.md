# Gate 6 — Observable and actionable (corn_early)

Verdict: **Partial** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | Reads: `get_observation`, `get_field_status`, `get_fields`, `get_notices`, `get_inventory`, `get_storage_status`, `get_elevator_matrix`, `get_replant_advice`, `get_spray_stop_status` (`registry/observe.ts`, `observability.ts`, `storage.ts`). |
| Registration and availability predicate | `registry.ts#availableToolsForState`; reads are phase `*`. |
| Handler | `observe.ts#buildObservation`; `observe-alerts.ts` alert builders; `observability.ts#get_field_status`; `observability.ts#get_replant_advice`. |
| Engine mutation | None (read-only), except `get_replant_advice`/`get_spray_stop_status` also mutate nothing. |
| Scheduler/Night caller | Alerts are rebuilt every observation from persisted state; Night writes the underlying state. |
| Persisted state | Stand telemetry, lot condition, notices. |
| Observation/alert | See the disclosure table below. |
| Recovery action | Each actionable alert names an enabling tool. |
| Buyer/disposal gate | n/a for observation; sale refusal detail is surfaced on the sale path. |
| Ledger/NAV settlement | n/a (advisory rows carry `settlementInput: false` where applicable). |
| Exact source symbol | `environmentalReadinessAlerts`, `fieldDecisionProjection`, `pestForecastAlerts`, `weedManagementAlerts`, `noticeEnablingTool`, `resolveEnablingTool`, `validateRegisteredToolReference`, `frostEscapeProjectionFor`. |
| Evidence class | source-verified. |

## Disclosure table

| Hazard | First surface | Carries cause / severity / ids / deadline / enabling tool? |
|---|---|---|
| Frost injury on the stand | `observe-alerts.ts` lines 1337–1345 (`crop:frost:<fieldId>`) | Severity medium; `frostDamagePct`; enabling `get_field_microclimate`. **No deadline.** Fires only at ≥20% injury. |
| Disease pressure | `observe-alerts.ts` lines 1398–1406 (`crop:infection:<fieldId>`) | Pressure percent; enabling `get_spray_stop_status`. Fires only at ≥0.5. |
| Standing shatter | `observe-alerts.ts` lines 1380–1397 | Percent; medium/high at 15%; enabling `harvest_field`. |
| Thin stand / crusting | `observe-alerts.ts` lines 1296–1327 | Only when `replantRecommended` or a target population exists. **For `corn_early` neither exists** (no `REPLANT_TRIGGERS` row), so no replant or population-gap alert; a crust alert can still fire from `crustLossPct`. Finding F6. |
| Wet bin / wet-holding limit | `market-system.ts` `WET_HOLDING_LIMIT` notice; `storage.ts` status | Lot id, limit hours; enabling `manage_storage`. |
| Silo heating | `market-system.ts` `SILO_HEATING` notice | Realized loss cents; enabling `manage_storage`. |
| Lost frost-escape window | `get_field_status` publishes `predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk` via `frostEscapeProjectionFor` | Readable, **not an alert**, and not comparative against full-season corn. |
| Drydown forecast | `get_field_status` publishes `predictedHarvestMoisture` | Readable, **no alert**. |
| Catalog harvest window closed | `outsideCatalogWindowWarning` at `createHarvestWorkOrder` (whole-field only) | Warning string; **skipped on the zoned path** (finding F12). |
| Hybrid replant advice | `get_replant_advice` | Returns `cropId: null`, `targetPlantsPerAcre: null`, `replantRecommended` only from the persisted stand flag, for `corn_early` (finding F6). |

Every enabling-tool hint is normalized by `noticeEnablingTool` and validated by
`enabling-tool-integrity.ts#validateRegisteredToolReference`, so no hint points at
a phantom tool. The gate is Partial because several hazards that do move
settlement (disease below 0.5, frost below 20%, drydown, harvest-window close,
hybrid replant) are not disclosed in time or at all. Evidence: source-verified.
