# Gate 6 - Observable and actionable

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Status tools**: `get_herd_status`, `get_herd_health_status`, `manage_dairy status`,
  observation tail, notices.
- **Engine sources**: `src/farmbench/engine/dairy-operations.ts#bulkTankObservation`,
  `#tankDumpNotice`, `#milkOutletBlock` (block reason + ignored args),
  `src/farmbench/engine/livestock-reportable.ts#milkHoldStatus`,
  `src/farmbench/engine/care.ts#careStatus`.
- **Disclosure**: dump share, tank temperature, safe max 4 C, full-dump 9 C, hold countdown,
  SCC/grade, enabling tool (`manage_dairy`, `milk_test`, `manage_livestock`).
- **Caveat**: pen-cleaning overdue is not a dairy care reason (feedlot-only
  `care.ts#penCleaningDueDays`), although bedding staleness is.

Result: **PASS with caveat**.
