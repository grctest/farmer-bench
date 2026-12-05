# 98 Stage 3 — Scheduling cuts

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `set_worker_schedule`, `manage_workforce` (roster/spray_duty/run_round), `delegate_work_order`, `harvest_field` |
| Reachable | **Fail for the persona** | (a) Flower harvest orders are created with operation `harvest` (`src/farmbench/tools/registry-work-order-harvest.ts:545-550`), whose required specialty is `machine_operator` (`src/farmbench/engine/scheduler/index.ts:253`) — the `cut_flowers` operation (`scheduler/work-orders.ts:52`) → `flower_cutter` mapping (:263) has no creator. A machine_operator (or the owner) is a qualified "cutter" (SL-08). (b) Booking additionally requires a **custom crew** covering the day (`handHarvestCrewCovers`, `registry-work-order-harvest.ts:51-64,555-575`) — hired workers do not count toward it (SL-10) |
| Executed | Partial | Scheduler binds qualified operators (`operatorQualifiedForOperation`, `scheduler/index.ts:283+`: employed, skill ≥ floor, specialty seam, fatigue/shift-cap); `reserveHoursForState`/`crewSlotsAfterReserves` bound the day. But the custom-crew check exists **only at booking** (grep: single caller) — activation/dispatch never re-check it, so a queued order can be activated without any crew (SL-10 bypass) |
| Effective | Fail | Binding a `flower_cutter`-specialty hand vs a `machine_operator` changes nothing at settlement (stage 4/5): the flower completion path never reads specialty or skill |
| Observable | Partial | `QUEUED` response names `HAND_HARVEST_CREW_REQUIRED` + `crewEnablingTool: manage_harvest` (:564-574); nothing warns that activation bypasses it |
| Settled/durable | Pass | Work-order progress/capacity accounting is generic and persisted |
| Repeatable | Partial | `setStandingDuty` cannot roster flower cutting at all (stage 4, SL-09) |

Trace: `harvest_field` → `createHarvestWorkOrder` → crew gate → `maybeActivateCropWorkOrder`/`bindRunnableCropWorkOrder` → scheduler dispatch (`runScheduler`) → `applyCropWorkOrderCompletion` → flower branch (stage 4).

Findings: SL-08 (High), SL-10 (High).
