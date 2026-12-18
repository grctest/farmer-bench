# Gate 6 - Observable and actionable

Evidence class: **source-verified**. Runtime not probed.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_notices`, `get_machinery_status` (43), `manage_sprayer action=status` (93.1), `get_field_status` (1.5), `get_spray_stop_status`, `get_crop_protection_label`, `get_work_order_resume` |
| Registration/availability predicate | All read tools are phase `'*'` or `M/A/E`; `availableToolsForState` |
| Handler | `registry/sprayer-hygiene.ts` status branch; `registry/observability.ts`; `registry/machinery.ts` status |
| Engine mutation | Read-only; `observe-views.ts#buildObservation` projects state |
| Scheduler/Night caller | `finance/compliance-night.ts#inspectionLotteryNight` writes `INSPECTION_FINE` notices; machinery Night writes calibration/freeze/fire notices |
| Persisted state | `notices[]`; alert fan-in; `compliance.violations[]`; `sprayerHygiene` |
| Observation/alert | `sprayerHygieneAlerts` merged at `observe-views.ts` line 5058; `NOTICE_TOOL_BY_CODE` at `observe-alerts.ts` lines 4406-4532 maps notice code -> enabling tool |
| Recovery action | The mapped tool (`calibrate_equipment`, `lay_up_machine`, `repair_machine`, `get_spray_stop_status`, `spray_field`, ...) |
| Buyer/disposal gate | Not applicable to the alert itself |
| Ledger/NAV settlement | Inspection fine posts through `payOrAccrue` on the Night the violation is caught |
| Exact source symbol | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Evidence class | source-verified |

## Disclosure quality

| Surface | Cause | Severity | Ids | Deadline | Enabling tool |
|---|---|---|---|---|---|
| `UNCLEANED_CHANGEOVER` refusal | Yes (changeover) | Error code | field/product/machine echoed | None | Yes, `manage_sprayer clean` embedded in the refusal type |
| `LABEL_VIOLATION` blocks | Yes (per reason) | Error code | field/product, per-zone blocks | None | Yes (`spray_field`) |
| `RESISTANCE_LIMIT` | Yes | Error code | field, resistance value | None | Yes (`scout_field`, `scout_field_visit`) |
| `SPRAYER_UNCALIBRATED` notice | Yes | Medium notice | order id in text | No explicit deadline | Yes via `NOTICE_TOOL_BY_CODE` -> `calibrate_equipment` |
| `TYRES_UNCALIBRATED`, `MACHINE_COLD_EXPOSURE`, `MACHINE_FIRE`-adjacent service notices | Yes | Medium | machine id | None | `calibrate_equipment`/`lay_up_machine` mapped |
| `sprayerHygieneAlerts` (residue, boom spill, expired storage) | Yes | `medium`/`high` | machine/product | None | **No** - the alert objects carry no `enablingTool`/`requires`, and the fan-in's inference (`observe-views.ts` lines 5091-5098) only reads a field, `requires`, or the literal "call <tool>" in the message, none of which these alerts provide |
| `EXPIRED_STOCK_APPLIED` notice | Yes | None | field | None | **No** - the code is absent from `NOTICE_TOOL_BY_CODE` and the notice carries no `enablingTool` |
| `REI_OVERRIDE_ILLNESS` notice | Yes | None | field/worker | Injury is 2 days | **No** - absent from the map, no field on the notice |
| `SPRAY_DRIFT_COMPLAINT` notice | Yes | None | neighbour | None | **No** - absent from the map |
| `MACHINE_FIRE` notice | Yes | None | machine | `readyTick` | **No** - absent from the map (recovery is `repair_machine`) |
| Inspection pending violation | Yes | Requirement row | violation id | `dueDay = violation.day` (already past) | Yes (`get_notices`) |

## Required proof

Earliest label/hygiene/calibration/service/work-window/neighbour/field alerts
disclose cause, severity, ids, deadline and registered `enablingTool`: **the
label and calibration refusals do; the hygiene alert family and four spray
notices do not**. There is no per-violation response deadline beyond the
recorded day.

**Verdict: Partially functional.**
