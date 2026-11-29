# Stage 11 — Failure modes and recovery (`generator_auto_transfer`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Rejection | Exact source symbol | Evidence class |
| --- | --- | --- |
| SCALE_NOT_MET / CAP / FUNDS / duplicate | `automation-assets.ts#buyAutomationAsset` (154–170) | source-verified |
| VALIDATION_ERROR on outage days | `power-system.ts#reportGridOutage` (174–176), `operations.ts` (980–995) | source-verified |
| no_execution_seam / power_unavailable | `automation.ts` (531–562) | source-verified |

## Complete trace

All rejections return unchanged state with specific codes; no cash/asset mint. `report_grid_outage` validates safe-integer days in [1,30] → `VALIDATION_ERROR`. Duplicate purchase refused (no second generator install). Failed Night executions logged with reasons. Evidence: source-verified; runtime not probed.

No finding for this stage.
