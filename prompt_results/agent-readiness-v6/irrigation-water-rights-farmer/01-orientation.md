# Stage 1 — Orientation

Horizon 365 days; seed/ruleset/scenario: not re-probed. Evidence: **source-verified**.

Dispatcher spine (all stages): `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `#providerVisibleTools` → `#exportToolSchemas` → `#availableToolsForState` → `validateToolArgs` → `normalizeToolArgKeys` → `invokeTool` (`src/farmbench/runner/dispatcher.ts`).

## Evidence matrix

| Tool / schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_water_status` (`*`) | `water.ts:111` (`waterToolEntries`) | field water budget projection incl. rights/wells/used ML, drought-adjusted capacity, window advice; enabling `buy_water_right` when no right (line 198) | none (read) | n/a | reads `state.water` | response; `fieldWaterBudgetView` is the shared projection | none | `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`; `tools/registry/water.ts#get_water_status` | source-verified | Pass |
| `get_field_status` (`*`) | `observability.ts:458` | field/stand read; water window advice via `irrigationWindowAdvice` (stage weight, peak stages) | none | n/a | reads soil water/stand stage | response | none | `water-rights.ts#irrigationWindowAdvice`, `#wellCapacityMm` | source-verified | Pass |
| `get_weather_forecast` (`*`) | `observe.ts:506` | seeded forecast read (intervals/confidence per lat.md/weather §Forecasts) | none | n/a | none | response | none | `src/farmbench/tools/registry/observe.ts#get_weather_forecast` | source-verified (existence) | Pass |
| `get_climate` (`*`) | `advanced-systems.ts:2346` | climate regime read | none | n/a | none | response | none | `src/farmbench/tools/registry/advanced-systems.ts#get_climate` | source-verified (existence) | Pass |
| `get_upcoming_obligations` (`*`) | `finance.ts:940` | payables/deadlines projection (loans, co-op calls, named deadlines) | none | n/a | reads finance/scheduled | response | none | `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations` | source-verified (existence) | Pass |
| Observation deadlines | — | `namedDeadlines` (observe-alerts) + water `winterisationStatus` (dueDay 280) publish the winterise wall in status rows; frost outlook only via forecast + `manage_water_ops status` | — | — | — | deadlines truncated to 8 in prompt view (lat.md/finance) — winterise deadline can be crowded out | — | `water-rights.ts#winterisationStatus` | source-verified | Partial |

## Notes

- Energy cost per ML is handler/catalog-derived (tariff stamped on the right at purchase, `energyCostCentsPerKwh`), visible via water status; the payable wall (winterise 6,000¢, burst 65,000¢, frost arm 18,000¢) is published in constants/lat docs and status projections.
- No orientation surface publishes a *field's* remaining annual ML beside its crop stage weight in one place — `get_water_status` (rights/capacity) and `get_field_status` (window advice) must be combined by the agent. Friction, not a blocker.

## Verdict

**Partially functional.** All orientation tools exist and disclose rights, capacity, stage windows, and obligations before water is committed; the combined budget view is split across two reads.
