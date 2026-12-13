# Stage 11 - Observation, status and the next enabling tool

Stage verdict: **Fully functional** technically.

The observation discloses the specialty, skill, parlor qualification, milkings due/done/missed, tank temperature, SCC, withdrawal ticks, qualified crew and the next enabling tool; the crew row adds duty status, fatigue, hours and certifications.

## Trace

| Field | Evidence (source-verified) |
|---|---|
| Milking status | [[src/farmbench/engine/observe-views.ts]] 4680-4720: `milkingsDue`, `milkingsDone`, `milkingsMissed`, `tankTempC`, `scc`, `withdrawalTicks`, `qualifiedCrew`, `enablingTool` (`delegate_work_order` / `get_herd_status` / `manage_livestock action=collect` / `sell_direct`). |
| Crew row | observe-views.ts 4056-4110: `specialty`, `parlorQualified`, `fatigue`, `hoursUsedToday`, `certifications`, `injury`, `illness`. |
| Alerts / herd detail | Withdrawal cause and tank dump through `herdWithdrawalClocks`/`tankDumpNotice` (observe-views.ts 3597-3623; observe.ts:1500-1640). |
| Recovery | No hidden state: assigning the specialty (`manage_workforce`), training (`train_worker`), resting (`rest_worker`), treating (`manage_dairy`), or waiting out withdrawal are all disclosed. |

## Findings

None.
