# Stage 4 - Scheduling, capacity and fatigue

Stage verdict: **Partially functional**.

Duty rosters place the hand on real days, the spray-duty rotation reserves a committed hand, fatigue is tracked and Night advances rest, and an over-capacity request queues with an activation path. The daily band has the same defect as the livestock-worker audit.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Standing duty | [[src/farmbench/engine/workforce.ts#setStandingDuty]] (312-390); spray duty [[src/farmbench/engine/workforce.ts#setSprayStandingDuty]] (391-479) requires `spray_hand` + 0.6 + availability.
| Duty window | [[src/farmbench/engine/workforce.ts#workerCommittedToSprayDuty]] (481-494) blocks a second spray binding; `advanceSprayStandingDuties` (565-660) rotates and penalises missed rounds.
| Capacity | [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]] (362-427); reserve includes duties (746-765).
| Fatigue | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); Night recovery 12 points (labor.ts:355-365; labor-system.ts:1145-1186).
| Over-capacity | Activation `DAILY_HOURS_EXCEEDED` with `end_day` (registry-work-order-activation.ts:347-364); queued order keeps an activation path.
| Night band | labor-system.ts:774-793 (max instead of sum, no cap check) - SPRAY-07 relates.

## Findings

- **SPRAY-07 (Low)** - the Night settlement of duty hours can exceed the 1.5x shift band.
