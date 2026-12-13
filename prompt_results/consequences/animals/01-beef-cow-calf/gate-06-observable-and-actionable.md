# Gate 6 - Observable and actionable

**Verdict: Partially functional.** Most damage is disclosed with a cause and an enabling tool before irreversible loss, but pre-death hunger tiers at herd detail and an early dystocia warning are incomplete.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_herd_status`, `get_herd_health_status`, `get_livestock_guide`, `manage_livestock action=standstill_status/reserves`, `check_rotation` |
| Registration/availability predicate | Herd exists; observation detail full |
| Handler | `buildObservation` and the herd/health projections (`src/farmbench/engine/observe.ts#buildObservation`, `#HerdObservation`, `src/farmbench/engine/observe-views.ts`) |
| Engine mutation | Read-only (observation never mutates herd state) |
| Scheduler/Night caller | Notices are pushed from the tick (`livestock-tick.ts`, `livestock.ts`) and alerts are derived at read time (`reserveAlerts`, `herdHealthAlerts`) |
| Persisted state | `notices`, `care`, `conditionScoreHistory`, `healthProgramme.tasks`, `treatments`, `disease` |
| Observation/alert | Fields: `healthPct`, `feedReserveKg`, `waterReserveL`, `frozenFraction`, `drinkableSharePct`, `coverDaysRemaining`, `nutrition.conditionScore/feedDaysRemaining/waterDaysRemaining/frozenWaterFraction`, `welfare`, `withdrawal`, `withdrawalClocks`, `standstill`, `calvingDue`, `beddingDry`, `coldWetRisk`, `predationRiskBand`, `predationRecoverySteps` (`observe.ts:1254-1356`). Alerts: `reserve:feed:*` (enabling `manage_livestock action=feed`), `reserve:water-frozen:*` (`manage_water`), `reserve:condition:*` (`get_herd_status`), `health:*` (`run_herd_diagnostic`) (`livestock-reserves.ts#reserveAlerts:765-824`, `herd-health-programme.ts#herdHealthAlerts:469-485`, merged at `observe-alerts.ts:2794`). Notices: `CARE_OVERDUE`, `HERD_INFECTION`, `HERD_PREVALENCE`, `DYSTOCIA`, `WATER_AVAILABILITY_LOW`, `STOCK_WATER_FROZEN`, `MATERIAL_VECTOR_EXPOSURE`, `HERD_ATTRITION`, `DISPOSAL_COMPOUND` |
| Recovery action | Each alert names its enabling tool (`enablingTool` field) |
| Buyer/disposal gate | The same persisted truth (withdrawal/standstill/clinical) is echoed in sale refusals |
| Ledger/NAV settlement | Not applicable to observation |
| Exact source symbol | `buildObservation` (`observe.ts`), `HerdObservation` (`observe.ts:1254`), `reserveAlerts` (`livestock-reserves.ts:765`), `herdHealthAlerts` (`herd-health-programme.ts:469`), `disposalCompoundingPreview` (`livestock-husbandry.ts:1601` via `src/farmbench/tools/registry/foundation.ts:411,455`) |
| Evidence class | source-verified |

## Earliest actionable disclosure by hazard

| Hazard | Earliest disclosure | Enabling tool | Resolves? |
|---|---|---|---|
| Low feed/water reserve | `reserveAlerts` at `< 3 days` cover (high under 1 day) | `manage_livestock action=feed`, `manage_water` | Yes |
| Frozen water | `water frozen` alert plus `frozenFraction`/`drinkableSharePct` | `manage_water`, `heat_paddock_water` | Yes |
| Overdue bedding/pen | `careStatus.reasons` (`bedding`, `pen_cleaning_due`) via `get_herd_status` | `husbandry_task bedding/pen_cleaning` | Yes |
| Overstocking | `welfare.issues` (`overstocked`) and space score | `move_herd`, `establish_paddock`, `assign_pasture` | Partly (pasture acres vs cap) |
| Due health task | `herdHealthAlerts` | `run_herd_diagnostic` | Yes |
| Dystocia risk | Only `calvingDue` (breeding window due date) before the Night roll; the `DYSTOCIA` notice is posted after the fact | `assist_birth` (requires being within 7 days of due) | Late but actionable |
| Mastitis/SCC | Dairy-only `scc`, `mastitis` fields; beef has none | `treat` / `milk_screen` | Dairy only |
| Quarantine | `standstill.quarantined` and sale refusal `QUARANTINE_BLOCK` | `standstill_status`, `report_disease`, vet clearance | Yes |
| Disposal clock | `disposalCompoundingPreview` in foundation herd status; `DISPOSAL_DUE` | `husbandry_task dispose` | Yes |

## Gaps

- `herdDetailNutritionStatus` and `nutritionShareAlerts` (per-head hunger/thirst roll-up) have no caller in `src` (only definitions at `livestock-reserves.ts:840,867`), so the published per-head hunger tiers are not surfaced. The tick's `HERD_HUNGER_THIRST` notice only runs when `livestockDetail !== 'herd'` and per-head animals exist (`livestock.ts:571-608`).
- There is no pre-calving dystocia alert beyond the due date: the risk is only priced when the Night tick calves the cow (`livestock-tick.ts:976-1001`).
