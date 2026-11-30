# Gate 06 — Observable and actionable — corn

Gate statement: status, grain, spray, and weather alerts disclose corn cause, severity, ids, deadlines, and the enabling tool before irreversible loss.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `get_field_status`-family reads via `src/farmbench/engine/observe.ts#buildObservation`; planting planner `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Registration/availability predicate | Observation tools registered in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and visible via `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Observation context builders in `src/farmbench/engine/observe.ts` (`buildObservationContext`) |
| Engine mutation | Read-only: frost risk (`#plantingFrostStandFails`), soil-temperature gate (`src/farmbench/engine/timing-curves.ts#soilTemperatureGate`), stress diagnostics |
| Scheduler/Night caller | Night briefing path in `src/farmbench/engine/tick.ts#runTick` output; scheduler deadlines from `#plantingWindowDeadlines` |
| Persisted state | No state change from observation; alerts reference field id, `cropStand` id, lot id, and day |
| Observation/alert | Late-window warning `#outsideCatalogWindowWarning`; drought `#waterStressKyDiagnostics`; pests `#pestObservationAlerts`; drydown `#estimateFieldHarvestMoisturePct` |
| Recovery action | Each alert names the enabling tool (replant order, spray order, drying/aeration, harvest scheduling) |
| Buyer/disposal gate | Grade/moisture previews quote the same discounts settlement will apply (no advisory-as-live pricing) |
| Ledger/NAV settlement | Cost previews are estimates; only executed work posts via `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass
Evidence class: source-verified.
