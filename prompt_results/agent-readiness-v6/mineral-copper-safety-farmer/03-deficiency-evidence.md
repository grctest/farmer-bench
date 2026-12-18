# Stage 3 — Deficiency evidence (`set_mineral_deficiencies` and aliases)

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✓ — **fully functional**. The prior "caller-forged deficiency flags" finding is **refuted** at current source. **source-verified**; no runtime probe.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `manage_livestock action=set_mineral_deficiencies`; aliases `set_deficiencies`, `record_deficiencies`, `assess_mineral_status` (the last is a follow-up-layer action, distinct from the read-only observe tool of the same name) → all map to `deficienciesFollowup` (`registry-livestock-followups.ts#FOLLOWUP_HANDLERS` lines 1612-1615). |
| Exact schema | `deficiencyFlags`/`deficiency_flags` declared in `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts` lines 967-970, 1199-1218); handler also reads `flags`/`deficiencies` defensively (904-910). Provider schema does not advertise the alias action names (Low drift noted under MC-04). |
| Registration / availability | Same single `manage_livestock` registry entry as stage 2; no duplicate tool. Routed through `manageLivestock` → `manageLivestockFollowups` (registry-livestock.ts line 404). |
| Handler | `deficienciesFollowup` (`registry-livestock-followups.ts` lines 894-935): collects caller arrays only to echo them in `ignoredArgs` (931); calls `deriveMineralDeficiencies(herd)` (911); writes via `setMineralDeficiencies(herd, flags)` (912); logs a `health` chain-audit row with `source:'state-derived'` (916-930). |
| Engine mutation | `livestock-nutrition.ts#deriveMineralDeficiencies` (288-298): emits `minerals low` only when `head>0 && inventoryKg < head×0.02×2`; `low condition` only at `conditionScore<2.5`; `poor health` only at `healthPct<60`; deduped/capped at 16. `#setMineralDeficiencies` (272-281) stores those flags; `#mineralStatus` (215-235) and `#mineralBalanceReport` (348-369) read them back for all agent surfaces. `deficiencySeverity` (196-203) derives severity from real flags, excluding `minerals low`. |
| Scheduler / Night caller | `applyMineralTick` (`livestock-nutrition.ts` 163-195, Night caller `livestock-tick.ts` 321) consumes cover and clears one real flag when covered; `deriveMineralDeficiencies` is never a caller-supplied verdict. |
| Persisted state & invariants | `herd.minerals.deficiencyFlags` finite array ≤16 of strings (`invariants-livestock.ts` 319-322). Flags originate only from state-derived helpers or from the already-filtered supplement path. |
| Observation / alert | `mineral:deficiency` alert in `observe-alerts.ts` 3176-3185 reflects persisted flags; `get_herd_status#minerals`, `get_welfare_report#mineralBalance`, `assess_mineral_status` all re-read persisted flags. The alert's enabling tool is `supplement_minerals` (MC-03). |
| Ledger / NAV | No direct posting; flags influence Night health/mortality through shortage/condition terms, which flow to `livestockNavValueCents`. Caller flags cannot create or clear an economic effect. |
| Exact source symbols | `registry-livestock-followups.ts#deficienciesFollowup`, `#FOLLOWUP_HANDLERS`; `livestock-nutrition.ts#deriveMineralDeficiencies`, `#setMineralDeficiencies`, `#mineralStatus`, `#mineralBalanceReport`, `#deficiencySeverity`, `#applyMineralTick`; `invariants-livestock.ts` 319-322; `observe-alerts.ts` 3176-3185. |
| Evidence class | **source-verified** |

## Evidence matrix

| Material claim | Class | Source | Result |
|---|---|---|---|
| Caller-reported `deficiencyFlags` cannot create a deficiency | source-verified | `deficienciesFollowup` 904-912 + `ignoredArgs` 931 | Confirmed (refuted prior finding) |
| Caller-reported flags/clearDeficiencies cannot clear an effect | source-verified | 746, 840-842, 884-886; `mineralBalancingDose` owns clearing | Confirmed |
| Flags are state-derived and bounded | source-verified | `deriveMineralDeficiencies` 288-298; invariant 319-322 | Confirmed |
| Read surfaces derive from persisted flags, not labels | source-verified | `mineralStatus`/`mineralBalanceReport` callers enumerated above | Confirmed |

## Stage verdict

Fully functional. The only remaining deficiency-related issue is the Low hint/disclosure drift (MC-03 alert tool name and MC-04 basis wording), not a forging path.
