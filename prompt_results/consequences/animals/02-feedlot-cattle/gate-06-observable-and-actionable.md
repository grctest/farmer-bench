# Gate 6 - Observable and actionable

**Verdict: Partial (source-verified).** Most feedlot failures surface before irreversible loss with
a named resolution tool, but the reserve alert path is calibrated to generic needs, and the disease
notices carry no enabling tool.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_herd_status` (`herd_id`, `detail`, `cursor`, `limit`), `get_livestock_movements`, `get_food_safety_status`, `get_processor_queue`, `get_herd_health_status`, `manage_livestock action=inspect/standstill_status` |
| Registration/availability predicate | read tools phase `'*'` |
| Handler | `foundation.ts#herdStatus`; `observe.ts#buildObservation`; `observe-alerts.ts#domainObservationAlerts`; `herd-health.ts` status |
| Engine mutation | none (reads projection of persisted state) |
| Scheduler/Night caller | Notices are written by the Night tick and appear in the next observation |
| Persisted state | Read from herd/lot/ledger; nothing new persisted
| Observation/alert | See table below |
| Recovery action | Named `enablingTool` on most alerts |
| Buyer/disposal outlet | n/a (observation gate) |
| Ledger/NAV settlement | none |
| Source and evidence class | Symbols above; **source-verified** |

## Earliest actionable observation by failure

| Failure | Earliest observation | Enabling tool | Resolves? |
|---|---|---|---|
| Ration gap | `get_herd_status.herdRationStatus` (completeness, missing) and herd `ration` projection with `switchPenalty` | `manage_livestock action=feed` | yes |
| Low feed reserve | `reserveAlerts` `reserve:feed:<id>` | `manage_livestock` action `feed` | **under-calibrated** (FL-06) |
| Frozen water | `reserveAlerts` `reserve:water-frozen:<id>` (only if a real `tMinC` is passed), Night `WATER_AVAILABILITY_LOW`, `STOCK_WATER_FROZEN`/`WATER_SYSTEM_FAILED` | `manage_water` | partly: the frozen alert can never fire from the observation caller's default 10 C |
| Heat/cold | feedlot 5-day heat-window alert (>=35 C) naming `manage_livestock action:shelter`; `COLD_STRESS_DANGER`; `THERMAL_SHELTERED` | shelter / water | yes |
| Overstocking | welfare `issues: ['overstocked']` above 0.85 of cap | move_herd | yes |
| Pen/manure decay | `careStatus.reasons` `pen_cleaning_due`, `bedding`, `MANURE_OVERFLOW` | `remediate_pen`, `remove_manure`, `manage_manure` | yes |
| BRD | `HERD_INFECTION` notice, `HERD_PREVALENCE`, `get_herd_status.withdrawal`, quarantine block | **none named on the notice** (no `enablingTool`, no `NOTICE_TOOL_BY_CODE` entry); the agent must infer `treat`/`call_vet` | **no** |
| Overdue health task | `herdHealthAlerts` via `dueHealthTasks` (severity high past 30 days) | `run_herd_diagnostic` | yes |
| Withdrawal | `withdrawal:<herd>` alert + `get_herd_status.withdrawalClocks` + sale refusal with cause | `get_herd_status` / treat | yes |
| Processor refusal | `get_herd_status.processorPickupRisk` (weather-derived) and `get_processor_queue`; the weight/welfare/withdrawal reasons only appear when the delivery tool is called | `send_to_processing` | partly |
| Clinical sickness | `CLINICAL_SICK` refusal from the sale gate | `manage_livestock action:treat` | yes (but see FL-03) |

## Gaps

- **FL-06**: `reserveAlerts(state)` is called with no options, so it uses 5 kg feed, 30 L water and
  10 C for every herd. A feedlot needs 10 kg/40 L; the alert is late and the frozen-water leg is
  unreachable from observation.
- The `HERD_INFECTION` and `HERD_PREVALENCE` notices are not in `NOTICE_TOOL_BY_CODE` and carry no
  `enablingTool`, so a text-only agent is told there is a problem but not which tool clears it.
- `processorDeliveryAcceptance` is only evaluated inside the delivery handlers; there is no
  read-only "would this load be accepted" preview on `get_herd_status`.
