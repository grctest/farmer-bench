# Gate 6 — Observable and actionable

**Verdict: Partially functional (source-verified).** Every major damage class surfaces through `buildObservation` with a resolvable `enablingTool`, and the recovery tools are available in the same phase. The gaps are that field spray contamination has no alert (only machine residue and boom-spill alerts) and the sprayer `residue_test` action is advisory-only.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `get_observation` (`*`), `get_food_safety_status` (`*`), `get_nav_breakdown` (`*`), `get_machinery_status` (`*`), `get_storage_status`, `get_work_order_resume` (`*`), `get_residue_status`, `manage_sprayer status` |
| Registration/availability predicate | Observation/read tools phase `*`; mutation tools M/A/E and state-gated as gate 1 |
| Handler | `observe.ts#buildObservation`; `observe-alerts.ts` alert builders; `observe-views.ts#projectExternalities`; tool handlers for the reads |
| Engine mutation | Read-only for observation; the enabling tool's own handler performs the mutation |
| Scheduler/Night caller | `buildObservation` rebuilds each round from persisted state; Night passes emit notices (withdrawal, wet holding, dead stock, shop ready) |
| Persisted state | Alerts and deadlines are derived from the same persisted state (`herd.treatments`, `machine.readyTick`, `inventory`, `sprayerHygiene`, `waste` markers) |
| Observation/alert | Withdrawal alert (`withdrawal:<herd>` → `get_herd_status`); `CLINICAL_SICK` refusal → `manage_livestock action:treat`; machine breakdown → `repair_machine`; `shopAlerts` ready/due; dead stock → `manage_predation`; storage wet/silo → `manage_storage`; `get_food_safety_status` → withdrawal countdown/treatment list; `get_nav_breakdown` → residue cap constants; `manage_sprayer status` → contamination maps |
| Recovery action | `noticeEnablingTool` + `finalizeAlert` validate the referenced tool against the live registry (`validateRegisteredToolReference`), so stale names resolve to `undefined` rather than a dead end; resolution goes through `resolveEnablingTool` (aliases) |
| Buyer/disposal gate | Refusal payloads include `enablingTool` for the resolving tool (e.g. `manage_sprayer clean`, `manage_livestock action:treat`) |
| Ledger/NAV settlement | `get_nav_breakdown`/`environmentalQualityBreakdown` publishes `residueNavCapCents`, pass credit and fail write-down; settlement costs are disclosed in `get_observation` cash flow/alert payloads |
| Exact source symbol(s) | `observe.ts#buildObservation`; `observe-alerts.ts#noticeEnablingTool`, `#finalizeAlert`, `#namedDeadlines`, `#sprayerHygieneAlerts`; `observe-views.ts#projectExternalities`; `observe-alerts.ts#salesAlertEnablingTool`; `livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Evidence class | `source-verified` |

## Observation coverage by damage class

| Damage | Earliest observation | Enabler resolves? | Missing / note |
|---|---|---|---|
| Disease / clinical sickness | `CLINICAL_SICK` code at sale; `outbreak` block in herd observation; `HERD_PREVALENCE` notice | `manage_livestock action:treat` | complete |
| Active withdrawal | `withdrawal:<herd>` alert; `get_food_safety_status` treatment countdown | `get_herd_status` (read) | complete; sale refusal code itself has generic enabler |
| Sprayer residue (machine) | `sprayerHygieneAlerts` machine line | `manage_sprayer clean` | complete |
| Field contamination | Only `manage_sprayer status` map; **no alert** | n/a | gap (F1) |
| Machine breakdown / repair | breakdown alert; `shopAlerts` ready/due; `get_machinery_status` | `repair_machine` | complete |
| Drying need | wet-holding / silo-heating alert; `manage_storage estimate` | `manage_storage` | complete |
| Replant window | `get_replant_advice`; field alerts | `get_replant_advice` | complete |
| Dead stock | `DEAD_STOCK_OVERDUE` | `manage_predation` | complete |
| Residue test result | `get_food_safety_status`, `get_residue_status`, NAV block | `get_residue_status` / `dispose_residue_failed_lot` | complete |
| Waste duty miss | `WASTE_INSPECTION` notice | `get_waste_status` | complete |

## Deadlines and window closure

- `namedDeadlines` publishes persisted settlement deadlines with `daysUntil` and severity; projection ids are filtered out so a projection is never presented as settlement.
- `get_work_order_resume` and `get_night_resume_plan` disclose the auto-cancel threshold and the window state before a paused order is cancelled.
- `get_food_safety_status` reports the persisted withdrawal ticks remaining and blocking treatment id; the agent can see the cost before the sale gate closes.

## Gaps

- **F1:** the field-contamination residual is invisible in the alert list and does not change any sale outcome.
- **F6:** `manage_sprayer` `residue_test` is a non-persisted advisory screen and may be mistaken for the paid persisted `run_residue_test`.
