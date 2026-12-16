# Gate 6 - Observable and actionable

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Status tools**: `get_herd_status`, `get_herd_health_status`, observation tail and notices.
- **Engine sources**: `src/farmbench/engine/care.ts#careStatus` (feed/water/bedding/vet/inspection
  ages, neglect flag, reasons, health penalty per day); `src/farmbench/engine/livestock-reserves.ts#reserveAlerts`
  (feed cover under 3 days, frozen water fraction, falling condition) and
  `#reserveQualityReport`; `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks` and
  `#herdHealthAlerts` (high severity past 30 days overdue);
  `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` codes with
  `#livestockSaleEnablingTool`.
- **Alert fields**: cause (code + message), severity, herd id, deadline/due day, enabling tool.
- **Recovery link**: each alert names the tool that can act (`manage_livestock`, `manage_water`,
  `call_vet`, `schedule_health_programme`).
- **Gap**: pen-cleaning overdue is only a care reason for feedlot
  (`care.ts#penCleaningDueDays` returns `null` for every other species), so a beef pen never
  raises that alert (FB-03).

Result: **PASS with caveat** - the main neglect and disease signals are disclosed before
irreversible loss; pen-cleaning is the missing one.
