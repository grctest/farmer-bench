# Stage 2 — Balancing (`manage_livestock action=minerals`)

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✓ — **fully functional** for a single non-toxic mineral dose. **source-verified**; no runtime probe.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `manage_livestock action=minerals`; aliases `mineral`, `mineral_supplement`, `supplement_minerals` all mapped to `mineralsFollowup` in `registry-livestock-followups.ts#FOLLOWUP_HANDLERS` (lines 1608-1611). `manage_livestock` is one registry entry (`livestock.ts#livestockToolEntries` order 81, `M/A/E`, `available: state.livestock.length>0`, `prerequisite:'livestock'`). |
| Exact schema | `manage_livestock` provider surface via `fallbackArgKeysFor` (`input-schema-fallbacks.ts#fallbackArgKeysFor`, lines 1401-1420) merges `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` (includes `inventoryLotId`, `lot_id`, `deficiencyFlags`, `clearDeficiencies`) with `COMMON_TOOL_ARG_KEYS` (`quantityKg`, `quantity`, `productId`, `herdId`). `MANAGE_LIVESTOCK_ACTIONS` (lines 3597-3629) advertises `minerals` but not its three aliases (Low drift, folded into MC-04 note). |
| Registration / availability | `manageLivestock` (`registry-livestock.ts` line 251) routes: `inspect`/`processor_queue`/`trim` short-circuit; `LIVESTOCK_ACTION_HANDLERS` claims feed/collect/water; then `manageLivestockFollowups` (line 404 → `registry-livestock-followups.ts` line 86) claims minerals. One handler per action, no duplicate tool name. |
| Handler | `mineralsFollowup` (`registry-livestock-followups.ts` lines 688-891): resolves `inventoryLotId`; requires lot product `mineral-mix` or `sheep-mineral` and unit `kg` (702-721); validates finite `quantityKg > 0` and `≤ lot.quantity` (722-732); proportionally debits `lot.quantity` and `lot.valueCents` (733-742); calls `supplementMinerals` (747-753); computes `mineralBalancingDose` (754-757); `setMineralDeficiencies` with at most the oldest flag cleared (758-763); caller `clearDeficiencies` echoed in `ignoredArgs` (746, 840-842). |
| Engine mutation | `livestock-nutrition.ts#supplementMinerals` (238-269) adds `quantityKg` to `herd.minerals.inventoryKg`, stamps `lastSupplementedYearIndex/Day`, sets `lastProductId`, and adds +0.5 health (capped 100). `#setMineralDeficiencies` (272-281) dedupes/slices ≤16 flags. `#mineralBalancingDose` (316-333): when reserve ≥ 2× daily need and a real flag exists, dose = one daily need and clears the oldest real flag. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts` line 321 calls `applyMineralTick` (`livestock-nutrition.ts` lines 163-195): consumes `head × 0.02 / 4` kg per tick, flags `minerals low` under 2× cover, and on Night clears one real flag when covered, publishing `MINERAL_BALANCED` (tick lines 326-338). |
| Persisted state & invariants | `HerdMineralState.inventoryKg` finite ≥0; `deficiencyFlags` ≤16 (`invariants-livestock.ts` 319-322). `MINERAL_KG_PER_HEAD_DAY = 0.02` (nutrition line 34) and the per-tick divisor 4 match the 4-phase clock. Year boundary: stamps use `yearIndex/day`; `applyMineralTick` recomputes cover each tick, so no stale cover survives rollover. |
| Observation / alert | Result data publishes `minerals: mineralStatus` and `balance: mineralBalanceReport` (843-844, 887-888); `MINERAL_BALANCED` notice on Night; `get_herd_status`/`get_welfare_report` re-read persisted state (stage 1). |
| Ledger / NAV | No ledger posting for a non-toxic supplement: the already-valued inventory lot is debited in kind; `cashCents` unchanged. `recordChainAudit` logs the feed/water duty (867-876). NAV effect is via reduced inventory value plus +0.5 health and eventual flag clearing in `livestockNavValueCents` (`zone-observability.ts` 321-362). |
| Exact source symbols | `registry-livestock-followups.ts#mineralsFollowup`, `#FOLLOWUP_HANDLERS`; `registry-livestock.ts#manageLivestock`, `#MANAGE_LIVESTOCK_ACTIONS`; `livestock-nutrition.ts#supplementMinerals`, `#setMineralDeficiencies`, `#mineralBalancingDose`, `#applyMineralTick`; `livestock-tick.ts` lines 321-338; `input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS`. |
| Evidence class | **source-verified** |

## Evidence matrix

| Material claim | Class | Source | Result |
|---|---|---|---|
| Accepted products are exactly `mineral-mix`/`sheep-mineral`, kg units | source-verified | `mineralsFollowup` 702-721 | Confirmed |
| Positive fractional `quantityKg` validated against lot quantity; rollback on invalid input before debit | source-verified | `mineralsFollowup` 722-742 | Confirmed |
| Inventory debit and health change persisted | source-verified | `supplementMinerals` 253-266 | Confirmed |
| Night reserve consumption and one-flag clearing | source-verified | `applyMineralTick` / `livestock-tick.ts` 321-338 | Confirmed |
| Caller `clearDeficiencies` cannot clear flags | source-verified | lines 746, 840-842, 884-886 | Confirmed |
| Second identical dose is idempotent at the domain layer | source-verified | no domain once-key/guard in `mineralsFollowup` (intended: re-dosing is allowed); dispatcher call-id dedupe only covers identical calls with a shared `callId` | N/A — repeated dosing is a legitimate action; copper-specific repeat is MC-01 |

## Stage verdict

The balancing mechanic is live and economical at the mechanic level: one inventory lot debit, one health bump, one nightly balancing pass. The unresolved consequence for copper-bearing lots is tracked as MC-01 in stage 4.
