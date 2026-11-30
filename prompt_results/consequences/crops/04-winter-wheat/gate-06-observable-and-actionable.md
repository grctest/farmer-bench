# Gate 06 — Observable and actionable — winter_wheat

Gate statement: vernalization, winterkill, Fusarium-window, sprout, and wet-bin alerts disclose cause, severity, ids, deadlines, and the enabling tool on the correct side of the boundary.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Status reads via `src/farmbench/engine/observe.ts#buildObservation`; planner `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Registration/availability predicate | Observation entries in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | `buildObservationContext` path; vernalization fields via `src/farmbench/engine/phenology.ts#vernalizationSatisfied` / `#vernalizationProgress` in observability |
| Engine mutation | Read-only: chill fraction, winterkill risk, leaf-wetness Fusarium window, drydown |
| Scheduler/Night caller | Night briefing in `src/farmbench/engine/tick.ts#runTick` output, year-one and year-two sides |
| Persisted state | No mutation; alerts name field, stand, and lot ids with year index |
| Observation/alert | Un-met vernalization, winterkill risk, wet head-emergence, sprout risk, wet bin — each with a resolving enabling tool |
| Recovery action | Replant, Feekes-timed spray, drying/aeration, harvest scheduling |
| Buyer/disposal gate | DON/grade previews match settlement discounts |
| Ledger/NAV settlement | Previews are estimates; only executed work posts |

Verdict: Pass
Evidence class: source-verified.
