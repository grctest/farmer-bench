# Gate 6 — Observable and actionable

**Verdict: PASS (with F-01 observation gap).** Every broiler hazard publishes an alert or
detail row that names the cause, the enabled tool and (where one exists) a deadline
before the batch is lost. Ammonia itself is **not** projected for poultry (only
`feedlot` gets `ammoniaPpm` in `herdDetailView`), and the poultry litter chore never
drives it (F-01).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | `get_herd_status` (`herd_id`, `detail`), `get_observation`, `get_species_status`, `get_food_safety_status`, `get_livestock_movements`, `get_herd_health_status` |
| Registration / availability predicate | All reads available every phase; `get_herd_status` caps detail at 25 rows |
| Handler | `buildObservation`, `herdDetailView`, `speciesChoreProjection`, `poultryAlerts`, `poultryNextActions`, `domainObservationAlerts` |
| Engine mutation | none (read-only projections; `ObservationBasis` marks advisory vs persisted) |
| Scheduler / Night caller | `observe-views.ts#buildObservationTail` merges alerts each observation build; `poultryAlerts`/`poultryNextActions` are pure |
| Persisted state | reads `HerdState`, `speciesDetail`, `poultryCycle`, `disease`, `treatments`, `incidents` |
| Observation / alert | Table below |
| Recovery action | each alert names its enabling tool |
| Buyer / disposal gate | `livestockSaleGate` refusal returns `enablingTool` from `livestockSaleEnablingTool` |
| Ledger / NAV settlement | n/a (read-only) |
| Exact source symbol | `poultryAlerts`, `poultryNextActions`, `poultryFlockObservation` (`poultry.ts`); `speciesChoreAlerts` (`species-husbandry.ts`); `careStatus`/`herdIsNeglected`/`penCleaningDueDays` (`care.ts`); `domainObservationAlerts` (`observe-alerts.ts`); `buildObservation` (`observe.ts`); `herdDetailView` (`observe-views.ts`) |
| Evidence class | source-verified |

## Earliest actionable observation by hazard

| Hazard | Alert / detail id | Cause and severity | Deadline / enabling tool |
|---|---|---|---|
| Overstocking | `herdWelfare` `issues: overstocked` (welfare band) + `HERD_ATTRITION` notice | density > 0.85 cap; welfare band steps at 0.6/0.85/1.0 | `manage_livestock action=sell` / reduce head; `overstock` feeds Night mortality |
| Litter decay | `speciesChoreAlerts` `species:<id>:manage_litter` + `herdDetailView.litter` (`conditionPct`, `lowThresholdPct`, `healthPenaltyPerDay`), plus `SPECIES_CHORE_MISSED` notice | `litterConditionPct` < 40 → −2 health/night | `perform_species_chore choreId=manage_litter` (14-day interval) |
| Brooder temperature | `speciesChoreAlerts` `check_brooder`; `herdDetailView.brooder` (`code`, `healthPenalty`, `note`) | outside 24–35 °C for 21 days; `assessBrooder` | `perform_species_chore choreId=check_brooder` / `manage_livestock action=microclimate` |
| Heat | `domainObservationAlerts` `broiler:heat_window:<id>` (forecast ≥ 32 °C within 3 days) | severity medium | `manage_livestock action=microclimate` + `manage_water_ops`; also `HERD_ATTRITION` once loss posts |
| Low water | `careStatus` `water_reserve_empty`, `herdDetailView` heat danger/water; `herdSufficiency` shortfall feeds `dailyMortality` | reserve < need | `manage_livestock action=water` |
| Phase-ration gap | `HUSBANDRY_DISCIPLINE` notice `broiler phase missed (feeding X, birds need Y)` | `gainMultiplier *= 0.6` | `manage_livestock action=feed` with the phase SKU |
| Disease / HPAI | `HERD_INFECTION`, `HERD_PREVALENCE`; reportable-HPAI alert naming `report_disease` | severity/quarantine | `manage_livestock action=report_disease` / `depopulate` |
| Mortality pickup | `speciesChoreAlerts` `mortality_pickup` + `careStatus` reasons | 7-day interval | `perform_species_chore choreId=mortality_pickup` — but it does not clear `disposalClock`/deadstock (F-07); `husbandry_task action=dispose` is the clearing action |
| Withdrawal | `herdDetailView.withdrawal` (product + days), `sale` refusal `WITHDRAWAL_BLOCKED` | blocking treatment | wait or `manage_livestock action=inspect` |
| Processing refusal | `poultry:next:process` (`send_to_processing`), `poultry:late-sale` high severity (`send_to_processing`), `IMMATURE_BATCH` / `DELIVERY_REJECTED` data reasons | age/weight/welfare/quarantine | `send_to_processing` when mature |
| Incident (fire/spill) | `HERD_FIRE_INCIDENT` / `HERD_SPILL_INCIDENT` naming `manage_livestock action=clean_incident` | severity 12/25/40 | `clean_incident` |
| Pen cleaning | `speciesChoreAlerts` `species:<id>:pen_cleaning` | bedding age > interval | `manage_livestock action=pen_cleaning` |

All alert `enablingTool` strings are normalized by `noticeEnablingTool` /
`resolveEnablingTool` so a text-only agent is not pointed at a phantom tool.
