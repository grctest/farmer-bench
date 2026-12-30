# Gate 6 — Observable and actionable

Verdict: **Pass with caveats** (source-verified).

Chore, poultry, care and disease observations disclose cause, severity, flock id, deadline and an enabling tool, with three defects recorded.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `get_herd_status`, `get_species_status`, `manage_poultry action=status`, `manage_livestock action=standstill_status`, `get_food_safety_status`, `get_herd_health_status`; `buildObservation`. |
| Registration / availability predicate | Reads are `*` phase; `get_species_status` available with livestock domain. |
| Handler | `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus`, `domainObservationAlerts`, `buildObservation` (with `cachedObservation`). |
| Engine mutation | None (reads only); `buildObservation` merges `speciesChoreAlerts` and `poultryAlerts`/`poultryNextActions` into `alerts` and exposes `poultryNextActions`. |
| Scheduler / Night caller | Notifications are also written on Night (`SPECIES_CHORE_MISSED`, `FLOOR_EGG_DEGRADED`, `HERD_PREVALENCE`, `HERD_ATTRITION`, `EGG_COLD_CHAIN`/`EGG_STALE`). |
| Persisted state | Alerts are derived from persisted stamps (`last*`, `floorEgg*`, `productUnits`, `disease`, `care`). |
| Observation / alert | `species:${id}:${choreId}` (due) and `:missed`; `species:${id}:neglected`; `species:${id}:pen_cleaning`; `poultry:shell`, `poultry:light`, `poultry:molt`, `poultry:housing`; `poultry:next:collect`; `reserve:feed:${id}`; `HEAL`/`careStatus.reasons`; `poultryNextActions` field on observation. |
| Recovery action | Every chore/animal alert carries `enablingTool` (`perform_species_chore choreId=…`, `manage_livestock action=feed`, `manage_poultry action=register`, `create_housing`); `resolve` is expressed as the tool name, not a link. |
| Buyer / disposal gate | `livestockSaleGate` returns code + reason + `enablingTool` + `daysRemaining` on a block. |
| Ledger / NAV settlement | Reads only. |

## Earliest actionable observations

- Empty feed/water reserve: `careStatus.reasons` always adds `feed_reserve_empty` / `water_reserve_empty` (even without a care ledger); `reserve:feed:${id}` fires high at <1 day.
- Stale litter: `speciesChoreAlerts` `species:${id}:manage_litter` at 14 d and `:missed` at 28 d.
- Overdue brooder: `species:${id}:check_brooder` at 7 d / `:missed` at 14 d.
- Uncollected eggs: `poultryNextActions` `poultry:next:collect` once `productUnits >= 12`; `FLOOR_EGG_DEGRADED` after grace.
- Overcrowding: `herdWelfare` issue `overstocked` above density 0.85 and `get_herd_status` capacity.
- Disease / standstill: `HERD_PREVALENCE`, `livestockSaleGate` `QUARANTINE_BLOCK` / `STANDSTILL_BLOCK` with `daysRemaining` and `enablingTool`.
- Withdrawal: `withdrawalCauseView` + `withdrawalTicksRemaining` on sale.

## Defects

1. **Generic reserve defaults for layers (F-05).** `domainObservationAlerts` calls `reserveAlerts(state)` with no options, and `herdDecisionProjection` uses `RESERVE_REPORT_INPUT` (`dailyFeedKg 5`, `dailyWaterL 30`). For 60 layers the true need is 6.6 kg / 15 L, so a flock with one day's feed reports ~0.02 d cover and a high alert.
2. **`collect_eggs` alert can dead-end (F-07).** `speciesChoreAlerts` names `perform_species_chore choreId=collect_eggs` and `register_species_detail` as the prerequisite, but the chore also requires a registered `poultryCycle` (`manage_poultry action=register`), which the alert does not name.
3. **Egg-sale next-action points at the wrong tool (F-13).** `poultryNextActions` emits `poultry:next:sell:${id}` with `enablingTool: 'manage_livestock action=sell'`. `manage_livestock action=sell` is `sellLivestock` (live head); the egg outlet is `sell_product` (`product=eggs`).

Evidence class: source-verified.
