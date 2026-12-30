# 10 — Capacity and gate rejection

**Stage verdict: partially functional.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| Owner daily cap gate | `activate_work_order`: `ownerHoursAfterBinding > 12` → `OWNER_HOURS_EXCEEDED` (`registry-work-order-activation.ts:348-361`), no state change (returns `state` unchanged) | source-verified |
| Owner fatigue gate | activation: `fatigue >= 90 || ownerWellbeingScore < 30` → `OPERATOR_EXHAUSTED` (`:341-345`); scheduler dispatch: `fatigue >= 90` pauses active order (`scheduler/index.ts:868-899`) | source-verified |
| Per-tick cap re-check | **absent** for interactive phases; owner hours accrue 2 h per active order per phase tick regardless of the 12 h cap (`labor-system.ts:610-620`, `:419-422`) | source-verified (F-05) |
| Hired worker gate | `operatorQualifiedForOperation` uses `workerAvailable` and `workerWithinDailyShiftCap` (`scheduler/index.ts:306-317`); `assign_task` rejects injured/ill/exhausted (`registry/labor.ts:1180-1200`) | source-verified |
| Unavailable hires can't be bound | same; `delegate_work_order` rejects injury/illness/fatigue via `operatorQualifiedForOperation` callback and `delegateWorkOrder` pre-check | source-verified |
| Queued work retry/reassign | queued order stays queued with `queuedReason: phase_capacity` + `enablingTool: end_phase` (`registry-work-order-activation.ts:1160-1175`); `delegate_work_order` rebinds; resume rejected with `OPERATOR_EXHAUSTED` (`registry/scheduler.ts:1370-1395`) | source-verified |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — `activate_work_order`, `delegate_work_order`, `assign_task` | `TOOL_REGISTRY` |
| Reachable | yes — rejections returned with specific codes | source-verified |
| Executed | yes — rejections are non-destructive (state unchanged) | source-verified |
| Effective | partial — no per-tick 12h owner enforcement; herd_work bypass (F-06) | source-verified |
| Observable | yes — `projectedHours`, `maxHoursPerDay`, `enablingTool: end_day` / `rest_worker` | `registry-work-order-activation.ts:352-361` |
| Settled / durable | yes — `workedHoursToday` invariant remains bounded | `invariants-extra.ts:3185-3188` |
| Repeatable | not re-probed | — |

## Gaps

- **F-04 (Medium)** / **F-05 (Medium):** shared seam excludes owner; split caps; no per-tick
  cap.
- **F-06 (Medium):** herd_work bypass.
- **F-14 (Low):** `delegateWorkOrder` relies on the optional callback for time-off/shift cap.
