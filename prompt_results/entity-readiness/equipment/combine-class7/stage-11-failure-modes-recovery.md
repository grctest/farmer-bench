# Stage 11 - Failure modes and recovery

## Stage question

Are breakdown, empty tank, full grain tank, mismatched header, out-of-window settings, overdue calibration, rock ingestion, muddy/frozen field, cold-start refusal, missing parts and lien-blocked sale each a specific, non-destructive rejection with an actionable next tool; and does a rejected harvest roll back without minting a lot or consuming hours/cash/inventory?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Each refusal has a named code in the handler. |
| Reachable | Pass | source-verified | Failures arise from real state, not caller labels. |
| Executed | Pass | source-verified | Rejections return the unchanged state. |
| Effective | Pass | source-verified | Codes carry `enablingTool` where recovery exists. |
| Observable & recoverable | Pass | source-verified | See matrix. |
| Settled & durable | Pass | source-verified | A rejected action writes nothing. |
| Repeatable & economical | Pass (technical) | source-verified | No harness crash path found. |

## Evidence matrix

| Failure | Code | Location | Recovery |
|---|---|---|---|
| Empty tank | dry pause | `machinery-system.ts:591-603` | `refuel` |
| Full grain tank | `GRAIN_TANK_FULL` | `scheduler/machine-capability.ts:316-329` | `unload_grain` |
| Header mismatch | priced override gate | `harvest.ts:454` | `configure_machine` |
| Out-of-window settings | `COMBINE_SETTINGS_LOSS` | `machinery-system.ts:1534-1546` | `configure_machine` |
| Overdue calibration | base rotor loss | `machinery-system.ts:1503-1513` | `calibrate_equipment` |
| Rock ingestion | damage + downtime | `harvest.ts:517` | `repair_machine` |
| Mud/frozen | `FROZEN_GROUND`/pause | `machinery-system.ts:629-640` | reschedule |
| Cold-start refusal | `coldStartFailureRisk` | `machinery.ts:1494` | `lay_up_machine` / winter fuel |
| Missing parts | `partsStatus: ordered` | `machinery-system.ts:507` | wait / shop |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `registry/machinery.ts:1478` | `release_lien` |

## Full trace

- A rejected tool call returns `{ state, code, data }` with the original state object; the engine only mutates on `OK`.
- The harvest path creates the lot inside `applyHarvestCompletion`, so a rejected order never reaches it.
- The grain-tank-full refusal carries the level and capacity in `data`, which is also the only place the agent sees them.

## Source-verified specifics

- Header mismatch requires an explicit override, so it is not silent.
- The lien gate is enforced on `sell_machine`, `settle_machine_auction` and `relist_machine_auction` (not on listing).

## Gaps

- **C7-F02 (Medium)**: a full grain tank is observable only at refusal.
- No runtime probe; "cannot crash the harness" is source-derived, not executed.
