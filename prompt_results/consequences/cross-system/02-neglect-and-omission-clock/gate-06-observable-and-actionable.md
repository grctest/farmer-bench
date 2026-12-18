# Gate 6 - Observable and actionable

**Verdict: PARTIAL.** Most due-work and deadline observations name the missed action, the affected id and a registered enabling tool, and the prompt's severity ranking keeps critical alerts and the nearest deadlines inside the bounded slice. Three gaps remain: the `CARE_OVERDUE` notice carries no enabling tool (`F-02-11`), the waste collection notice is not backed by a fine or standing change (`F-02-04`), and the notice-to-comply fine is never emitted because no notice writer exists (`F-02-05`).

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days. No runtime probe.

## Observation and actionability

| Clock | First actionable observation | Names the missed action | Severity | Affected ids | Deadline | Enabling tool | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Care | `CARE_OVERDUE` notice plus `get_herd_status` care row and reserve alerts | partly - "overdue husbandry duties" | none on notice; reserve alert medium/high | herd id | no | **none on the notice**; reserve alerts name `manage_livestock` / `manage_water` | `livestock-tick.ts#careOverdueNotice` | source-verified; gap `F-02-11` |
| Feed / water reserve | `reserve:feed:<id>` / `reserve:water-frozen:<id>` / `reserve:condition:<id>` | yes - cover days and frozen share | medium; high under one day | herd id | no | `manage_livestock`, `manage_water`, `get_herd_status` | `livestock-reserves.ts#reserveAlerts` | source-verified |
| Milking / tank | `WARM_TANK` / `COOLER_FAILURE` notice and `dairy:<id>:WARM` finance alert | yes - tank temperature and dump | high | herd id | no | `manage_dairy` | `observe-alerts.ts#enterpriseAlerts`, `dairy-operations.ts#tankDumpNotice` | source-verified |
| Maintenance | `shop:due_service:<machineId>` named deadline | yes - overdue service | n/a deadline | machine id | due now | `schedule_maintenance` | `observe-alerts.ts#namedDeadlines` | source-verified |
| Calibration | verification readout and stale cooler stamp on the machinery view | partly - kind-specific debit | n/a | machine id / kind | no | `calibrate_equipment` | `machinery-logistics.ts#machineryServiceDiagnostics` | source-verified |
| Planting / harvest window | `planting_window` deadline, `OVERDUE_ORDER`, `STALE_PAUSED_ORDER` | yes - field/crop or order id | n/a / notice | field/crop/order id | yes | `plant_field`, `resume_work_order`, `activate_work_order` | `work-order-planning.ts#plantingWindowDeadlines`, `scheduler/index.ts` carry-over | source-verified |
| Waste collection | `COLLECTION_MISSED` notice | yes - last pickup and due day | none | due ordinal in message | due day in message | `collect_waste` | `waste-system.ts#advanceWasteNightTick` | source-verified; gap `F-02-04` |
| Spill | `SPILL_PENALTY` and `COMMUNITY_COMPLAINT` notices | yes - spill id and posted cents | notice only | spill id | no | `contain_spill` | `waste-system.ts#advanceWasteNightTick` | source-verified |
| Notice-to-comply | `NOTICE_FINE` branch | yes - notice day and total | notice only | no id | no | `file_report` (mapped) | `waste-system.ts#advanceWasteNightTick` | source-verified; **no writer** (`F-02-05`) |
| Dead stock | disposal deadline in observation; `WASTE_INSPECTION` notice | partly - herd/deadline hours | notice only | herd id | hours | `get_waste_status`, disposal tools | `observe-views.ts` deadstock row, `waste-system.ts` inspection | source-verified |
| Owner workload | `WELLBEING_STATUS` notice, `get_owner_status`, `get_action_capacity` fatigue multiplier and slip risk | yes - band and rest recommendation | n/a | owner | no | `get_owner_status` | `wellbeing-system.ts#ownerStatus`, `capacity.ts#capacityTruthView` | source-verified |

## Prompt-side guarantees
- Alerts are severity-ranked and deduplicated before the prompt slice (`providers/prompt.ts#selectPromptAlerts`), deadline-bearing alerts get an extra floor beyond the ranked cap, and dropped critical alerts/deadlines/enabling tools are recorded on the window record instead of disappearing silently.
- Deadlines are sorted by days-until and the nearest eight are always included in the truncation payload; overdue deadlines are clamped to -7 days so an old miss stays visible but does not crowd out newer ones.
- Tools named by alerts, deadlines and notices are pushed into the visible tool slice, so an enabling tool is discoverable even if it would otherwise be filtered.
- Observation ids are stable and deduplicated; the invariant hub checks stable notice re-emission.
