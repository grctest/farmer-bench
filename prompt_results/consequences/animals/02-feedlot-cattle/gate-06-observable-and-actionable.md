# Gate 6 - Observable and actionable

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Status tools**: `get_herd_status`, `get_herd_health_status`, `get_inventory`, notices,
  observation alerts.
- **Engine sources**: `src/farmbench/engine/care.ts#careStatus` (feed, water, bedding, vet,
  inspection, and the feedlot-only `pen_cleaning_due`); `#penCleaningDueDays`;
  `src/farmbench/engine/livestock-reserves.ts#reserveAlerts`;
  `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks`, `#herdHealthAlerts`;
  `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (returns reasons
  weight/welfare/disease/residue/slot); `#processorCapacityGate`.
- **Enabling tool mapping**: `livestockSaleEnablingTool`, `nextActions` in `.withProcessorSlotBooking`
  refusal; `noticeEnablingTool`.
- **Deadline disclosure**: slot day and capacity are published before delivery.
- **Gap**: no feedlot-specific fire alert; only the shared incident notice.

Result: **PASS with caveat**.
