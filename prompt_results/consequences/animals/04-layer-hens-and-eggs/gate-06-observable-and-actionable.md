# Gate 6 - Observable and actionable

**Verdict: Pass with gaps.** Chore, poultry, care and disease alerts name the cause and enabling tool before loss, but the warm cold-chain branch cannot be observed because no egg-lot writer stamps `holdingTempC`.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_herd_status`, `get_species_status`, `manage_poultry action=status`, `get_herd_health_status`, `get_livestock_guide` |
| Registration/availability predicate | Flock exists; species detail registered for chores |
| Handler | `buildObservation`, `poultryAlerts`, `poultryNextActions`, `speciesChoreAlerts`, `careStatus` |
| Engine mutation | Read-only |
| Scheduler/Night caller | Notices pushed by Night passes; alerts at read time |
| Persisted state | `notices`, `care`, `speciesDetail`, `poultryCycle`, `disease`, `treatments` |
| Observation/alert | `reserveAlerts` feed/water/condition; `health:*`; `poultry:*` (no coop, shell below 80, light below 14 h, molt, chicks to place, hatch due); `poultryNextActions`; `SPECIES_CHORE_MISSED`; `FLOOR_EGG_DEGRADED`; `EGG_COLD_CHAIN`/`EGG_STALE`; care reasons |
| Recovery action | Named per alert (e.g. `manage_poultry action=light`, `manage_livestock action=collect`) |
| Buyer/disposal gate | Same state echoed by sale refusals |
| Ledger/NAV settlement | Not applicable |
| Exact source symbol | `poultryAlerts` (`poultry.ts:901`), `poultryNextActions` (`:1056`), `speciesChoreAlerts` (`species-husbandry.ts:657`), `advanceSpeciesChoresNight` (`:1029-1059`) |
| Evidence class | source-verified |

## Earliest disclosure

| Hazard | Disclosure | Enabling tool | Resolves? |
|---|---|---|---|
| Low feed/water | `reserveAlerts` (high under 1 day) | `manage_livestock action=feed`, `manage_water` | Yes |
| Missed brooder/litter | `SPECIES_CHORE_MISSED` | `perform_species_chore` | Yes |
| Stale litter | Night `LOW_LITTER_HEALTH_PENALTY` on health; welfare issue | `manage_litter` | Yes |
| Uncollected eggs | `poultryNextActions` `collect` at >= 12 units; `FLOOR_EGG_DEGRADED` with remaining collectable | `manage_livestock action=collect`, `collect_eggs` | Yes |
| Shell below 80 | `poultry:shell` alert | molt / cull | Partly |
| Low light | `poultry:light` and next action | `manage_poultry action=light` | Yes |
| Disease | `HERD_INFECTION`, `HERD_PREVALENCE`, standstill | `treat`, `report_disease` | Yes |
| Warm egg storage | `EGG_COLD_CHAIN` only if `holdingTempC` was stamped | none stamps it for eggs | No (gap) |
| Stale eggs | `EGG_STALE` at 21 days | `sell_product` | Yes |

## Gaps

- The warm-storage branch reads `holdingTempC`, but no egg-lot writer stamps it (finding M-02); the default is treated as safe, so a warm lot raises no alert.
- Floor-egg aging always uses a fixed 20 C coop temperature (finding M-01), so a hot coop is not reflected in the alert or the loss.
