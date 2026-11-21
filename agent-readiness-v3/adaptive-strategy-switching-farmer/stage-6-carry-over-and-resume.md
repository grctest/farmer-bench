# Stage 6 — Carry-over and resume

## Intended behavior

Paused/overdue orders carry across days with bounded auto-cancel and explicit resume rules; standing night automations can propose work on the non-interactive Night tick; old enterprises keep consuming nightly costs until terminated. Intent: `lat.md/scheduler.md#Carry-over and resume` / `#Standing night automations` / `#Capital automation`, `lat.md/simulation.md#Phase clock`.

## What works now

- **FIXED (S3, runtime verified):** night automations survive the carry-over pass. `createSchedulerSystem` seeds `let working = automation.state` (`src/farmbench/engine/scheduler/index.ts:980-988`), adds `AUTOMATION_EXECUTED` notices to `working` (`:989-1004`), and the default-on carry-over block now rebuilds from `working`, not from the original `state`: `const notices = [...working.notices]` (`:1009`), `working.workOrders.map(...)` (`:1015`), `working = { ...working, workOrders, notices }` (`:1084`). v2's "carry-over overwrites automation state" is gone.
- **Runtime confirmation:** seed 1, `set_automation` with `ruleId: AUTO-IRR, kind: irrigation_timer, fieldId: F-001, triggerPct: 100, amount: 6, enabled: true`, then a night tick: `WO-AUTO` orders 0→1 and notice `NOTICE-AUTO-0-3-0` present. `lat.md/scheduler.md#Standing night automations` now matches code.
- **FIXED (S4/N2):** resume is a real, state-derived tool surface. `set_resume_conditions` attaches/clears `min_soil_temp`/`max_soil_moisture`/`wind_below`/`no_rain_next_ticks` gates (`src/farmbench/tools/registry/scheduler.ts:924-982`, `src/farmbench/engine/scheduler/carry-over.ts:90-103`); `get_work_order_resume` now accepts `workOrderId`, looks the order up, and evaluates `autoResumeDecision` against real state (`scheduler.ts:849-918`); `resume_work_order` re-validates gates and activates when eligible (`scheduler.ts:986-1059`). A seed-1 probe confirmed `UNKNOWN_WORK_ORDER` for a bogus id and `not_paused` for a non-paused order — no longer caller-trusting.
- `autoResumeDecision` is now called in the engine: the night scheduler invokes `autoResumePlan(workOrders, ...)` (`src/farmbench/engine/scheduler/index.ts:1089-1098`), closing v2's "no engine caller" gap. Overdue bump/cancel constants are shared from `carry-over.ts` (`AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_AUTO_CANCEL_DAYS = 21`, `OVERDUE_BUMP_CAP = 7` at `:20,27,36`).

## What is broken / missing now

- **Night auto-resume is telemetry-only (S4 residual).** `autoResumePlan` decisions are counted into `resumeTelemetry.plannedResumes` (`src/farmbench/engine/scheduler/index.ts:1096-1114`) but the resulting `resume` decisions are never applied to the work orders; actual resumption goes through the agent's `resume_work_order` tool. The night context also omits `observed`, so `resumeConditionsMet` is not consulted in the night pass (`carry-over.ts:366-375`).
- **NEW LOW (N4): pausing a `proposed` order yields a harness-classified error.** Seed-1 probe: `pause_work_order` on a `proposed` order returned `HARNESS_ERROR` / `harness:true` with `invalid work order transition: proposed -> paused_operator` (`src/farmbench/tools/registry/scheduler.ts:283` → `src/farmbench/engine/scheduler/work-orders.ts` transition guard). This blocks exercising resume tools until the order is activated, and the tool description does not state the precondition. It is an error-classification/discoverability issue with a workaround (activate first), not a state corruption.
- `sunkCostCents` on a closed-window cancel is a preview only; no settlement entry is posted (see stage 5).
- `get_observation` is intentionally unavailable in reflection (`src/farmbench/runner/dispatcher.ts:494`), so paused-order status cannot be observed at day close without a `get_work_orders` call.

## Exact fixes

1. Apply eligible `autoResumePlan` decisions to the night work orders (or document that resumption is agent-driven via `resume_work_order` and drop the misleading `plannedResumes` telemetry). Pass a state-derived `ObservedConditions` into the night context so resume gates actually gate.
2. Change `pause_work_order` to return a domain rejection code (not `HARNESS_ERROR`) for a `proposed` order, and state the "activate before pause" precondition in the tool description.
3. Post the `sunkCostCents` booking on a real cancel path (stage 5 fix).
