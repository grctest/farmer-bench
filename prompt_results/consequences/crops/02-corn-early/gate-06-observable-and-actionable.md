# Gate 06 — Observable and actionable — corn_early

Gate statement: field, frost, disease, drydown, and wet-bin alerts disclose the lost escape, cause, severity, ids, deadlines, and enabling tool in time to act.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Status reads via `src/farmbench/engine/observe.ts#buildObservation`; planner `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Registration/availability predicate | Observation entries in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` via `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `buildObservationContext` path in `src/farmbench/engine/observe.ts` |
| Engine mutation | Read-only: lost-window math from `CALIBRATED_PLANTING_WINDOWS.corn_early`; frost `#plantingFrostStandFails`; soil-temp `#soilTemperatureGate` |
| Scheduler/Night caller | Night briefing in `src/farmbench/engine/tick.ts#runTick` output |
| Persisted state | No mutation; alerts name field, stand, and lot ids |
| Observation/alert | Early-window/forfeited-escape notice; chill risk; disease pressure (`#pestObservationAlerts`); drydown (`#estimateFieldHarvestMoisturePct`); wet bin |
| Recovery action | Each alert resolves an enabling tool (replant, fungicide, drying/aeration, harvest scheduling) |
| Buyer/disposal gate | Grade previews use the inherited `corn` profile — the same truth as settlement |
| Ledger/NAV settlement | Previews are estimates; only executed work posts (`src/farmbench/engine/ledger.ts#postLedgerEntry`) |

Verdict: Pass
Evidence class: source-verified.
