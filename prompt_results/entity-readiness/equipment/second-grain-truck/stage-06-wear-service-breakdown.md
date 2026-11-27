# Stage 6 — Wear, service and breakdown (second grain truck)

Wear, service, neglect uplift and breakdown recovery are live shared systems with persisted consequences for every machine in this batch.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Service clocks | source-verified | `engine/machinery.ts:208-220,515,603-611` 100 h and 500 km; `machinery-system.ts:1460-1485` accumulates km in every ruleset; `runScheduledMaintenance` (`:1724-1838`) charges 2% of value + 12,000¢ and clears both clocks. |
| Breakdown | source-verified | `engine/machinery.ts:266-276` `breakdownHazard=min(.25,.01+.15*((100-condition)/100)*min(1,hours/10))`; `machinery-system.ts:367-408` adds neglect/cold and caps at 0.6, sets `outOfService`, 2-day (5 if condition<20) `readyTick`, and pauses bound orders (`:426-480`). |
| Work-rate factor | source-verified | `engine/machinery.ts:286-293` returns 1 at ≥70, 0.8–0.9 at 40–69 and 0 below 40; consumed by dairy yield (`livestock-tick-helpers.ts:538-541`) and grounding. |

## Complete trace

- **Executed** — Night systems run `runScheduledMaintenance`, `applyMachineOdometer`, `applyMachineLayUp` and cold exposure (`machinery-system.ts:515-524`).
- **Effective** — condition, resale, `outOfService`, `readyTick` and work orders all change.
- **Observable** — SERVICE_DUE / MAINTENANCE_DEFERRED / MACHINE_GROUNDED notices name `schedule_maintenance`/`repair_machine`.
- **Settled** — balanced `repairs`/`cash` posting; insufficient cash defers with no partial write.
- **Repeatable** — 230+ lines of idempotent maintenance path keyed by machine and day.

## Stage verdict: **Fully functional**

Applicable findings: odom-drift.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
