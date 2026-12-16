# Stage 3 - Partner enterprise work

Verdict: **Fully functional**.

Goal: feed, water, care, health, planting, spraying, harvest and work orders for the second domain, with capacity and qualification shared.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Herd work | `manage_livestock` action tables (`registry-livestock*.ts`); care/health via `care.ts`/`livestock-health.ts` | source-verified |
| Field work | `fieldWorkToolEntries` (`field-work.ts`) plant/spray/harvest/fertilise/irrigate with zone scope |
| Work orders | `schedulerToolEntries` lifecycle (`start/activate/pause/cancel/resume/reorder`) | source-verified |
| Capacity | `capacityResourcesForState` derives crew `1 + employed`, serviceable machines, trucks; shared reserve `resolveOverheadReserveHours` | source-verified |
| Qualification | `operatorQualifiedForOperation` (skill, certification, shift cap, CDL) | source-verified |
| Contention | one scheduler dispatches both domains in deterministic priority order; preemption for higher priority | source-verified |
| Starvation guard | reserve floor and chore reservation; `get_action_capacity` publishes chore hours reserved | source-verified |

## Gate results

All applicable gates pass: one capacity pool with a published reserve means neither enterprise can silently starve the other without visible reservation.

No findings at this stage.
