# Stage 3 — Minerals (`manage_livestock action=minerals` and deficiency aliases)

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✓ — **fully functional** for the mineral mechanic itself, with one Low hint drift. Claims **source-verified**.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `manage_livestock action=minerals` (also aliases `mineral`, `mineral_supplement`, `supplement_minerals`); deficiency-recording aliases `set_mineral_deficiencies`, `set_deficiencies`, `record_deficiencies`, `assess_mineral_status` (follow-up layer); read-only `assess_mineral_status` tool. |
| Exact schema | `manage_livestock` provider schema declares `inventoryLotId`/`lot_id`, `quantityKg`/`quantity`, `deficiencyFlags`/`deficiency_flags`, `clearDeficiencies` via `fallbackArgKeysFor('manage_livestock')` and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts` lines 967–970, 1200–1276, `fallbackArgKeysFor` 1401–1420). `assess_mineral_status` is read-only `observe` order 2.01 (`w3-read-tools.ts#assessMineralStatusTool`). |
| Registration / availability | `manage_livestock` is `livestockToolEntries` order 81, `M/A/E`, `available: state.livestock.length>0`, `prerequisite:'livestock'`; aliases are handler-table entries in `registry-livestock-followups.ts` lines 1608–1616, not duplicate registrations. |
| Handler | `mineralsFollowup` (`registry-livestock-followups.ts` lines 688–891): resolves `inventoryLotId`, requires lot product `mineral-mix` or `sheep-mineral` and unit `kg`; validates finite positive `quantityKg <= lot.quantity`; debits the inventory lot; calls `supplementMinerals(herd, quantityKg, clock, [], mineralProductId)`; computes `mineralBalancingDose`; clears at most the single oldest real flag; `setMineralDeficiencies`. `deficienciesFollowup` derives flags from state (`deriveMineralDeficiencies`) and echoes caller flags as ignored. |
| Engine mutation | `supplementMinerals` (`livestock-nutrition.ts#supplementMinerals`, lines 238–269) adds `quantityKg` to `herd.minerals.inventoryKg`, stamps `lastSupplementedYearIndex/Day`, `lastProductId`, retains remaining flags, +0.5 health. `applyMineralTick` (lines 163–195) consumes one daily need each tick and clears one flag at night when covered; `mineralBalancingDose` (lines 316–333) publishes that rule. |
| Scheduler / Night caller | `livestock-tick.ts#advanceHerdForTick` calls `applyMineralTick` at lines 321–325 and publishes `MINERAL_BALANCED` notices at 326–338 when a flag clears. |
| Persisted state & invariants | `HerdMineralState.inventoryKg` finite ≥0, `deficiencyFlags` array capped at 16 (`invariants-livestock.ts` lines 311–322). `MINERAL_KG_PER_HEAD_DAY = 0.02` (`livestock-nutrition.ts` line 34). |
| Observation / alert | `mineralStatus` published by `get_herd_status` (CN-B resolved); `observe-alerts.ts` lines 3176–3186 publishes `mineral:deficiency` alert. **The alert names `supplement_minerals`, which is an action alias but not a registered tool** — CN-I (Low). The read tool `assess_mineral_status` publishes `coverDays` and state-derived severity. |
| Ledger / NAV | Mineral lot value is debited from inventory (`quantityKg`/`valueCents` proportional) and credited into the herd reserve; no cash ledger post for the supplement itself (the lot already carries book value). Copper-vet cost is posted when poisoning occurs (stage 4). |
| Exact source symbols | `livestock-nutrition.ts#mineralBalancingDose`, `#applyMineralTick`, `#supplementMinerals`, `#deriveMineralDeficiencies`, `#mineralStatus`, `#deficiencySeverity`; `registry-livestock-followups.ts#mineralsFollowup`, `#deficienciesFollowup`; `livestock-tick.ts` line 321; `w3-read-tools.ts#assessMineralStatusTool`; `observe-alerts.ts` lines 3176–3186. |
| Evidence class | `source-verified` |

## Evidence matrix

| Material claim | Evidence class | Source | Result |
|---|---|---|---|
| Deficiency flags are state-derived, not caller-forged | source-verified | `deriveMineralDeficiencies`; caller flags echoed ignored | Confirmed |
| Dose units kg and lot quantity consumed | source-verified | `mineralsFollowup` lines 722–742 | Confirmed |
| Night balancing clears a real flag | source-verified | `applyMineralTick`; `livestock-tick.ts` 321–338 | Confirmed |
| Mineral correction changes health/deficiency state | source-verified | `supplementMinerals` + `setMineralDeficiencies` | Confirmed |
| Alert enabling tool resolves to a registered tool | source-verified | `observe-alerts.ts` 3178/3183 | **No — CN-I (Low)** |

## Stage verdict

Fully functional for the mechanic. One Low drift (CN-I) in the agent-facing hint; no core-loop blocker.
