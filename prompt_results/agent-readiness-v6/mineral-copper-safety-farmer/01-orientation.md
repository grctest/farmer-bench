# Stage 1 — Orientation

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✓ — **fully functional** for the mineral-balancer's situational reads, with one Low disclosure drift (MC-04). **source-verified**; no runtime probe.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `assess_mineral_status` (observe, order 2.01, phase `*`, readOnly); `get_herd_status` (livestock, order 130, foundation read, `detail: herd\|cohort\|individual`); `get_welfare_report` (animal-care, order 91, phase `*`); `track_condition` (animal-care, order 91.5, `M/A/E`, `available: state.livestock.length>0`); `assess_copper_risk` (observe, order 2.02, phase `*`, readOnly). |
| Exact schema | `assess_mineral_status`: `herdId`/`herd_id`; handler reads `mineralStatus` fields — `inventoryKg`, `dailyNeedKg`, computed `coverDays`, `daysSinceSupplemented`, `deficiencyFlags`, `severityFromReportedFlags`, `conditionScore` (`w3-read-tools.ts#assessMineralStatusTool`, lines 491-540). `get_herd_status`: closed `inputSchema` with `herd_id`, `detail` enum, `cursor`, `limit` ≤ 25 (`foundation.ts#PLACEHOLDER_TOOLS`, lines 134-170). `get_welfare_report`: `herdId` via COMMON keys; `track_condition`: `herdId`, `mode` (`start\|stop`). `assess_copper_risk`: `herdId`/`herd_id`, `productId`/`product_id`, positive `quantityKg` (`w3-read-tools.ts#assessCopperRiskTool`, lines 542-598). |
| Registration / availability | `w3ReadToolEntries` (`w3-read-tools.ts` lines 673-680) spread once into `observabilityToolEntries` (`observability.ts` line 2922) — exactly one registry entry each; no placeholder/shadow. `TOOL_REGISTRY` duplicate check in `tools.md`/`registry.ts` holds. Foundation placeholder entries are provider-visible (`lat.md/tool-plumbing.md#System tool groups`). |
| Handler | `assessMineralStatusTool.invoke` resolves herd (default first herd) and returns `mineralStatus`; `foodSafetyStatusTool.invoke` (lines 401-489) publishes herd withdrawal countdowns from persisted treatments; `herdStatus` (`foundation.ts#herdStatus`, line 304) publishes `minerals: mineralStatus(herd, clock)` (line 469), `withdrawal` (478-487), `bcsTrend` (491), `care`, `reserves`; `get_welfare_report.invoke` (animal-care lines 884-918) merges `mineralBalanceReport` (905) and `bcsTrend` (901); `track_condition.invoke` seeds/clears `conditionScoreHistory` (932-974). |
| Engine mutation | None — all stage-1 tools are reads. `mineralStatus`, `mineralBalanceReport`, `deficiencySeverity`, `bcsTrend`, `bodyConditionScore` are pure (`livestock-nutrition.ts` 215-235, 348-369, 196-203; `livestock-depth.ts` 18-79). |
| Scheduler / Night caller | `track_condition` seeds `conditionScoreHistory`; `src/farmbench/engine/livestock-depth.ts#nextBcsHistory` appends nightly for tracked herds (14-entry cap), called from the Night tick so BCS trend is a live series, not a cached label. |
| Persisted state & invariants | `HerdMineralState.inventoryKg/deficiencyFlags` (≤16 flags, `invariants-livestock.ts` lines 319-322); `herd.conditionScoreHistory` (≤14, finite 1..5, `invariants-livestock.ts` 160-167). `get_herd_status` pages detail at 25 rows, so no unbounded read. |
| Observation / alert | `observe-alerts.ts` lines 3176-3204 publishes `mineral:deficiency` and `mineral:copper` alerts; lines 3205-3217 pre-warn sheep against cattle `mineral-mix` and name `sheep-mineral` with `manage_livestock action=minerals`. `observe-alerts.ts` 4170-4195 publishes copper margin/cause from persisted state, including individual `diseaseId === COPPER_DISEASE_ID`. |
| Ledger / NAV | No posting on reads. `mineralBalanceReport`/`bcsTrend` feed `get_welfare_report` and `get_herd_status`; downstream NAV uses `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (lines 321-362) which prices health/condition/head once from persisted truth. |
| Exact source symbols | `w3-read-tools.ts#assessMineralStatusTool`, `#assessCopperRiskTool`, `#foodSafetyStatusTool`; `foundation.ts#herdStatus`, `#PLACEHOLDER_TOOLS`; `animal-care.ts` tool entries at 878/924; `livestock-nutrition.ts#mineralStatus`, `#mineralBalanceReport`, `#deficiencySeverity`; `livestock-depth.ts#bodyConditionScore`, `#bcsTrend`, `#nextBcsHistory`; `observe-alerts.ts` 3176-3217, 4170-4195. |
| Evidence class | **source-verified** |

## Evidence matrix

| Material claim | Class | Source | Result |
|---|---|---|---|
| Inventory, daily need and cover visible without diagnosing beyond state | source-verified | `w3-read-tools.ts#assessMineralStatusTool` 511-535 | Confirmed |
| Deficiency flags shown as reported, not caller-authoritative | source-verified | `mineralStatus` reads `herd.minerals.deficiencyFlags` (227-233); handler ignores caller flags | Confirmed |
| BCS trend visible | source-verified | `track_condition` + `get_welfare_report` + `herdStatus` 491 | Confirmed |
| Copper band/risk visible pre-dose | source-verified | `assessCopperRisk`, `assessCopperRiskTool`, observe-alerts 3187-3204 | Confirmed |
| Disclosure text matches flag provenance | source-verified | `assessMineralStatusTool` description/basis 500/535 calls flags "caller-reported" though they are state-derived | **No — MC-04 (Low)** |

## Stage verdict

The intended orientation loop is live: an agent can read cover, flags, BCS trend and copper risk before committing. MC-04 is a Low text/provenance drift; it does not block the loop.
