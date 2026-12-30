# Stage 11 — Observation, status and the next enabling tool

Prompt section 3.11.

Evidence class: **source-verified**.

## Evidence matrix

| Field | Where | Evidence |
|---|---|---|
| specialty | `readiness.crew[].specialty` | `engine/observe-views.ts` | source-verified |
| skill | `readiness.crew[].skill` (via worker record) | `engine/observe-views.ts` | source-verified |
| cadence | `parlourCrew[].milkingsDue`, `milkingsPerDay` on `manage_dairy status` | `engine/observe-views.ts`; `tools/registry/animal-care.ts` | source-verified |
| fatigue / hours | `readiness.crew[].fatigue` (worker record), `hoursUsedToday`, `shiftHours` | `engine/observe-views.ts` | source-verified |
| tank temperature | `parlourCrew[].tankTempC`, `bulkTank.tankTempC` | `engine/observe-views.ts` | source-verified |
| SCC / mastitis | `parlourCrew[].scc`, `.mastitisCases` | `engine/observe-views.ts` | source-verified |
| withdrawal days | `parlourCrew[].withdrawalTicks` | `engine/observe-views.ts` | source-verified |
| milkings done | `parlourCrew[].milkingsDone` | `engine/observe-views.ts` | source-verified |
| next enabling tool | `parlourCrew[].enablingTool`; `manage_dairy status.enablingTool` | `engine/observe-views.ts`; `tools/registry/animal-care.ts` | source-verified |
| alerts name the gate | `tankDumpNotice` alert (`manage_dairy`); rejection payloads carry the blocking code and `enablingTool` | `engine/observe-alerts.ts`; `registry-livestock.ts` | source-verified |
| status echo | `manage_workforce action=status` → specialty, minSkill, skill, certAttempts | `tools/registry/workforce.ts` | source-verified |

## Gap

- **MILK-05 (Medium):** `parlourCrew[].enablingTool` selects
  `'delegate_work_order'` when `qualifiedCrew.length === 0`. The correct next
  step is `manage_workforce action=specialty` (or `hire_worker` /
  `train_worker`). `manage_dairy get_dairy_status` already publishes the right
  one, so the two readouts disagree.
- **MILK-06 (Medium):** no alert is raised for `milkingQueued` or for a herd
  with `missedMilkings > 0` at start of day.

## Stage verdict

**Observable** — every state field is disclosed; one next-tool pointer is wrong.
