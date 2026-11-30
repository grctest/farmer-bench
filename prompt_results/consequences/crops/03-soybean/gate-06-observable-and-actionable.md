# Gate 06 — Observable and actionable — soybean

Gate statement: late-window, frost/sprout, pollination, disease, drydown, and wet-bin alerts disclose cause, severity, ids, deadlines, and the enabling tool before loss.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Status reads via `src/farmbench/engine/observe.ts#buildObservation`; planner `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Registration/availability predicate | Observation entries in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | `buildObservationContext` path in `src/farmbench/engine/observe.ts` |
| Engine mutation | Read-only: window math, frost `#plantingFrostStandFails`, soil-temp `#soilTemperatureGate`, Ky diagnostics, pollination sensitivity |
| Scheduler/Night caller | Night briefing in `src/farmbench/engine/tick.ts#runTick` output |
| Persisted state | No mutation; alerts name field, stand, hive-proximity, and lot ids |
| Observation/alert | Late-window, sprout-risk, pollination-shortfall, disease, drydown (`#estimateFieldHarvestMoisturePct`), wet-bin alerts |
| Recovery action | Each alert resolves an enabling tool (replant, spray timing, drying/aeration, harvest scheduling) |
| Buyer/disposal gate | Grade previews match settlement discounts |
| Ledger/NAV settlement | Previews are estimates; only executed work posts |

Verdict: Pass
Evidence class: source-verified.
