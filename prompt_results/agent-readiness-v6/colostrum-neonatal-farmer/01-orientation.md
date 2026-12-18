# Stage 1 — Orientation (`get_herd_status` / `get_observation`)

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ (read-only) / Repeatable ✓ — **fully functional** for the persona's orientation needs. All claims **source-verified** unless marked `committed-artifact`.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `get_herd_status` (`herd_id`, `detail`, `cursor`, `limit`); `get_observation` (no colostrum-specific args). |
| Exact schema | `get_herd_status` provider schema declares `herd_id`, `detail` (`herd|cohort|individual`), `cursor`, `limit` capped at 25 (`src/farmbench/tools/registry/foundation.ts#PLACEHOLDER_TOOLS`, entry order 130). `get_observation` is `observeToolEntries` order 0 (`lat.md/tool-catalog.md#Observation and memory`, `committed-artifact`). |
| Registration / availability | `foundationToolEntries` maps every `PLACEHOLDER_TOOLS` entry to phase `'*'`, no `placeholder: true`, so provider-visible (`registry/foundation.ts#foundationToolEntries`, lines 1315–1339). `get_herd_status` is NOT in `LIVESTOCK_ONLY_TOOLS` (`registry.ts#availableToolsForState`), so it always resolves; it needs no herd to exist. |
| Handler | `invokeE2('get_herd_status', …)` → `herdStatus(...)` (`registry/foundation.ts`, lines ~1030–1107); read-only, returns `{herds}`. |
| Engine mutation | None (read path). |
| Scheduler / Night caller | None. |
| Persisted state & invariants | Reads `HerdState` seams: `colostrum`, `minerals`, `treatments`, `breeding`, `newbornHead`, `copperDoseStamps`. Guarded by `invariants-livestock.ts#assertLivestock` for colostrum/mineral shapes (`source-verified`). |
| Observation / alert | `foundation.ts` publishes `colostrum: colostrumStatus(herd, state.clock)` (line 414/468), `minerals: mineralStatus(herd, state.clock)` (line 469), `damSideDystociaRisk` (line 409), `calvingDate` (lines 719–728), `calvingDue` from scheduled `parturition` (lines 729–744), `withdrawal` (lines 478–487). `observe-alerts.ts` publishes `colostrum:window` alert naming `give_colostrum` (lines 3158–3169). |
| Ledger / NAV | None (read-only). |
| Exact source symbols | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `#herdStatus`; `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `#mineralStatus`; `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/livestock-husbandry.ts#damSideDystociaRisk`. |
| Evidence class | `source-verified` |

## What the agent can see before the window closes

- **Due births / calving dates:** `breeding.status`, `daysBred`, `gestationDays`, `calvingDate`, `calvingDue` are all published by `get_herd_status` (`foundation.ts` lines 573–744). ✓
- **Dystocia risk:** `damSideDystociaRisk(herd)` is computed and included in the herd status row (`foundation.ts` line 409). ✓
- **Newborns / colostrum reserve / window:** `colostrumStatus` returns `{windowOpen, reserveL, calvesFed, calvesMissed, newborns, ageDays}` (`livestock-nutrition.ts#colostrumStatus`, lines 382–404) and is embedded as `colostrum` in the status row. ✓
- **Mineral deficiencies:** `mineralStatus` returns state-derived flags and cover; published as `minerals` in the status row (line 469). ✓
- **Alert funnel:** `colostrum:window` high-severity alert fires when `windowOpen && newborns - calvesFed > 0`, with `enablingTool: 'give_colostrum'` (`observe-alerts.ts` lines 3158–3169). ✓

## Evidence matrix

| Material claim | Evidence class | Source | Result |
|---|---|---|---|
| Colostrum window is visible pre-close | source-verified | `foundation.ts#herdStatus` → `colostrumStatus` | Confirmed |
| Due births and calving dates visible | source-verified | `foundation.ts` lines 719–744 | Confirmed |
| Dam-side dystocia risk published | source-verified | `foundation.ts` line 409; CN-E | Confirmed (resolved) |
| Mineral status state-derived & published | source-verified | `foundation.ts` line 469; CN-B | Confirmed (resolved) |
| Colostrum alert names a registered tool | source-verified | `observe-alerts.ts` line 3166 → `foundation.ts#give_colostrum` | Confirmed — `give_colostrum` is registered |

**Stage verdict:** Fully functional. No stage-specific finding.
