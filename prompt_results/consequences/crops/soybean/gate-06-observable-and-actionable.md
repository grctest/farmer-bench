# Gate 6 — Observable and actionable

**Verdict: Partial.** Most soybean failure channels disclose cause, severity, ids and an enabling tool before irreversible loss. A late harvest window has no proactive deadline/alert, and the standing-shatter alert is not the settlement number.

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_observation`, `get_crop_guide`, `get_work_orders`, `get_notices`, `get_inventory`, `get_storage_status` (read-only `observe` domain). |
| Registration and availability predicate | `observeToolEntries`/`observabilityToolEntries`, phase `'*'`, always available. |
| Handler | `registry/observability.ts#getFieldStatus`, `registry/observe.ts#observeToolEntries`, `registry/observability.ts#getCropGuide`. |
| Engine mutation | None (observation only); `buildObservation` reads settled state. |
| Scheduler/Night caller | `observe.ts#buildObservation` after each tick; `observe-alerts.ts` alert builders. |
| Persisted state | Read from stand/field/lot/ledger; nothing mutated. |
| Observation/alert | Planting-window deadline rows (`plantingWindowDeadlines`, enabling `plant_field`, late tiers, replant tool); `outside_catalog_window` reason on plant/harvest; flowering-heat alert; water-stress alert with Ky; infection alert; standing-shatter alert; silo-heating notice; bin-full notice (`sell_grain`, `build_structure`); pollination shortfall block (`shortfallPct`, `requiredHivesPerAcre`, `enablingTool` `manage_bees`/`spray_field`); bloom-spray hive-risk alert. |
| Recovery action | Each alert names a registered enabling tool; `noticeEnablingTool`/`validateRegisteredToolReference` gate the hints against provider-visible names, and legacy aliases resolve (`ENABLING_TOOL_NAME_ALIASES`). |
| Buyer/disposal gate | Observation surfaces the same persisted lot quality the sale gate uses (`observe-views.ts#harvestExplainView` calls the settlement helpers). |
| Ledger/NAV settlement | No observation path posts; the explain block is observation-only. |
| Exact source symbol | `work-order-planning.ts#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`; `observe-alerts.ts` flowering-heat/water-stress/infection/shatter branches, `#fieldDecisionProjection`; `enabling-tool-integrity.ts#validateRegisteredToolReference`; `enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES`. |
| Evidence class | source-verified. |

**Why partial.** Soybean's harvest window (Sep 25–Nov 15) is only disclosed as a non-blocking warning at the moment a harvest is booked; `plantingWindowDeadlines` publishes planting deadlines only, so a mature standing soybean has no deadline row before Nov 15 and no alert when the window closes. The generic standing-shatter alert reads `stand.shatterPct`, which no settlement path consumes (F4), so the number the agent sees is not the number the lot will settle at. Every other channel above has a resolving enabling tool.
