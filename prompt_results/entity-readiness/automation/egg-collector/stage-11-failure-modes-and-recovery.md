# Stage 11 — Failure modes and recovery (`egg_collector`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Rejection | Exact source symbol | Evidence class |
| --- | --- | --- |
| SCALE_NOT_MET / CAP / FUNDS / duplicate | `automation-assets.ts#buyAutomationAsset` (154–170) | source-verified |
| UNKNOWN_PRODUCT / UNKNOWN_ID / VALIDATION_ERROR | `operations.ts` (862–863, 441–443, 379–384) | source-verified |
| no_execution_seam / power_unavailable | `automation.ts` (531–562) | source-verified |

## Complete trace

All rejections return unchanged state with specific codes; no cash/inventory mint. The collector's dated lot id prevents a second collection the same day. Duplicate purchase refused at the tool boundary (`PRECONDITION_FAILED` + `ALREADY_INSTALLED`). Failed Night executions logged with reasons. Evidence: source-verified; runtime not probed.

No finding for this stage.
