# 59 Stage 6 — Windows (`manage_work_windows`)

Gate verdict: **Partial** (source-verified).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_work_windows action=read\|enable` `M/A/E` | `workWindowToolEntries` order 108 | `enableWorkWindows` seeds seam; read `assessWorkWindow(state, field?.trafficable ?? true)` | enable stamps seam only | **owner Night caller:** `createLaborSystem`→`runNightDomainPasses`→`advanceWorkWindowNight(next,clock,seed,{activeEvents,completedTick})` | cached `today` = upcoming day+1 (year rollover handled) | windows + alert ids | none | `tools/registry/work-windows.ts`; `engine/work-windows.ts#workWindowForDay:94,#advanceWorkWindowNight:148,#assessWorkWindow:189,#workWindowGate:304,#workWindowGateForOrder:340`; `engine/labor-system.ts:837,874` | source-verified | Partial |

Verified: smoke ≥55 closed (≥35 marginal), lightning base 0.06 ×2 summer/×0.4 else, +2 h restart; codes `LIGHTNING_WINDOW/SMOKE_RESTRICTED/TRAFFICABILITY/OK`, enabling `manage_work_windows` or `install_tile` for trafficability; scheduler dispatch uses `workWindowGateForDispatch` with persisted trafficable+override. Default-enabled caching is **not** automatic: absent seam → neutral reads and `advanceWorkWindowNight` no-ops; `enable` (or session seeding) required — lat `weather.md:65` describes enablement, tool description says opt-in. Next-day recovery is just the next Night cache.

Finding C59-3 (Medium): read without `fieldId` assesses trafficable=true, and spray verdict ignores trafficability unless `sprayTrafficable` option passed (stage 1) — reads can contradict booking gates.
