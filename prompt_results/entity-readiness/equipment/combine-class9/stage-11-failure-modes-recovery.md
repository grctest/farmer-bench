# Stage 11 - Failure modes and recovery

## Stage question

Are breakdown, empty tank, full tank, mismatched header, out-of-window settings, overdue calibration, rock ingestion, muddy/frozen field, cold-start refusal, missing parts, a 35-day-lead order arriving after harvest and a lien-blocked sale each specific, non-destructive and actionable; and does a rejected harvest roll back cleanly?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Named codes. |
| Reachable | Pass | source-verified | Real-state failures. |
| Executed | Pass | source-verified | Rejections return unchanged state. |
| Effective | Pass | source-verified | `enablingTool` where recovery exists. |
| Observable & recoverable | Pass | source-verified | See matrix. |
| Settled & durable | Pass | source-verified | No write on rejection. |
| Repeatable & economical | Pass (technical) | source-verified | No crash path found. |

## Evidence matrix

| Failure | Code | Location | Recovery |
|---|---|---|---|
| Empty tank | dry pause | `machinery-system.ts:591-603` | `refuel` |
| Full tank | `GRAIN_TANK_FULL` | `scheduler/machine-capability.ts:316-329` | `unload_grain` |
| Header mismatch | priced gate | `harvest.ts:454` | `configure_machine` |
| Out-of-window | `COMBINE_SETTINGS_LOSS` | `machinery-system.ts:1534-1546` | `configure_machine` |
| Overdue calibration | base loss | `machinery-system.ts:1503-1513` | `calibrate_equipment` |
| Rock | damage + downtime | `harvest.ts:517` | `repair_machine` |
| Mud/frozen | `FROZEN_GROUND` | `machinery-system.ts:629-640` | reschedule |
| Cold start | risk 0.25 | `machinery.ts:1494` | winter fuel / lay-up |
| Missing parts | `partsStatus` | `machinery-system.ts:507` | wait / shop |
| Late order | `LEAD_TIME_EXCEEDS_HORIZON` | `registry/machinery.ts:959-974` | order earlier / used |
| Lien sale | `SALE_REQUIRES_LIEN_RELEASE` | `registry/machinery.ts:1478` | `release_lien` |

## Full trace

- Rejected calls return `{ state, code, data }` with the original state.
- The harvest lot is created only inside `applyHarvestCompletion`.

## Source-verified specifics

- A new class-9 ordered inside 35 days of harvest end is refused at buy time rather than accepted and undeliverable.

## Gaps

- **C9-F02 (Medium)**: full tank observable only at refusal.
- No runtime probe.
